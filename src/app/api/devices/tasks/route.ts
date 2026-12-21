import { NextRequest, NextResponse } from "next/server";
import { authenticateDevice } from "@/lib/device-auth";
import { getPool } from "@/lib/db";
import { sendLiveActivityUpdate } from "@/lib/live-activity-push";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const device = await authenticateDevice(request);
    if (!device) return NextResponse.json({ error: "Invalid device credential." }, { status: 401 });

    const client = await getPool().connect();
    try {
      await client.query("begin");
      const next = await client.query(
        `select a.id,a.task_id,a.operation,a.package_name,a.parameters,a.risk,t.instruction
         from pulse_private.actions a
         join pulse_private.tasks t on t.id=a.task_id
         join pulse_private.devices d on d.id=$1 and d.revoked_at is null
         where a.status='approved'
           and a.operation in ('app.open','screen.inspect','ui.scroll','ui.back','ui.click_text','ui.set_text')
           and t.owner_id=$2
           and (t.device_id is null or t.device_id=$1)
           and exists (
             select 1
             from jsonb_array_elements(coalesce(d.capability_manifest->'capabilities','[]'::jsonb)) cap
             where cap->>'status'='available'
               and coalesce(cap->'operations','[]'::jsonb) ? a.operation
               and (a.operation <> 'app.open' or cap->>'appId'=a.package_name)
           )
         order by t.created_at,a.sequence
         for update of a skip locked
         limit 1`,
        [device.id, device.owner_id]
      );
      if (!next.rowCount) {
        await client.query("commit");
        return NextResponse.json({ action: null }, { headers: { "Cache-Control": "no-store" } });
      }

      const action = next.rows[0];
      await client.query("update pulse_private.actions set status='claimed',claimed_at=now() where id=$1 and status='approved'", [action.id]);
      await client.query("update pulse_private.tasks set status='running',device_id=$2,updated_at=now() where id=$1", [action.task_id, device.id]);
      await client.query(
        "insert into pulse_private.task_events(task_id,event_type,detail) values($1,'action_claimed',$2::jsonb)",
        [action.task_id, JSON.stringify({ actionId: action.id, deviceId: device.id })]
      );
      await client.query("commit");
      return NextResponse.json({ action }, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
  } catch {
    return NextResponse.json({ error: "Device queue is temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const device = await authenticateDevice(request);
    if (!device) return NextResponse.json({ error: "Invalid device credential." }, { status: 401 });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid action result." }, { status: 400 });
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid action result." }, { status: 400 });
    }
    const input = body as { actionId?: unknown; status?: unknown; result?: unknown };
    if (typeof input.actionId !== "string" || !/^[0-9a-f-]{36}$/i.test(input.actionId) ||
        !["completed", "failed"].includes(String(input.status))) {
      return NextResponse.json({ error: "Invalid action result." }, { status: 400 });
    }
    let payload: string;
    try { payload = JSON.stringify(input.result ?? {}); } catch {
      return NextResponse.json({ error: "Invalid action result." }, { status: 400 });
    }
    if (payload.length > 10000) return NextResponse.json({ error: "Result too large." }, { status: 413 });

    const updated = await getPool().query(
      "update pulse_private.actions a set status=$1,result=$2::jsonb where a.id=$3 and a.status='claimed' and exists(select 1 from pulse_private.tasks t where t.id=a.task_id and t.device_id=$4) returning a.task_id",
      [input.status, payload, input.actionId, device.id]
    );
    if (!updated.rowCount) return NextResponse.json({ error: "Action not found or not claimed by this device." }, { status: 404 });

    await getPool().query(
      "insert into pulse_private.task_events(task_id,event_type,detail) values($1,$2,$3::jsonb)",
      [updated.rows[0].task_id, "action_" + input.status, JSON.stringify({ actionId: input.actionId, result: input.result ?? {} })]
    );
    const aggregate = await getPool().query(
      "select count(*) filter(where status not in ('completed','failed','rejected','cancelled'))::int as pending,count(*) filter(where status='failed')::int as failed from pulse_private.actions where task_id=$1",
      [updated.rows[0].task_id]
    );
    if (aggregate.rows[0].pending === 0) {
      await getPool().query(
        "update pulse_private.tasks set status=$2,completed_at=now(),updated_at=now() where id=$1",
        [updated.rows[0].task_id, aggregate.rows[0].failed > 0 ? "failed" : "completed"]
      );
    }
    void sendLiveActivityUpdate(device.owner_id, input.status === "completed" ? "An approved action finished on your device." : "An approved action needs attention.", input.status === "failed").catch(() => {});
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not save the action result." }, { status: 503 });
  }
}

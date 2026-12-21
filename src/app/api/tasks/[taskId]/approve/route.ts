import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { sendLiveActivityUpdate } from "@/lib/live-activity-push";

export const runtime = "nodejs";

export async function POST(request: NextRequest, context: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(taskId)) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid approval request." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Select the exact actions to approve." }, { status: 400 });
  }
  const input = body as { actionIds?: unknown };
  if (!Array.isArray(input.actionIds) || !input.actionIds.length || input.actionIds.length > 20 ||
      input.actionIds.some(id => typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) ||
      new Set(input.actionIds).size !== input.actionIds.length) {
    return NextResponse.json({ error: "Select each action once before approving." }, { status: 400 });
  }

  const client = await getPool().connect();
  try {
    await client.query("begin");
    const task = await client.query(
      "select id,status from pulse_private.tasks where id=$1 and owner_id='workspace' for update",
      [taskId]
    );
    if (!task.rowCount || !["awaiting_approval", "queued"].includes(task.rows[0].status)) {
      await client.query("rollback");
      return NextResponse.json({ error: "This task is no longer awaiting approval." }, { status: 409 });
    }

    const selected = await client.query(
      "select id from pulse_private.actions where task_id=$1 and id=any($2::uuid[]) and status='proposed' for update",
      [taskId, input.actionIds]
    );
    if (selected.rowCount !== input.actionIds.length) {
      await client.query("rollback");
      return NextResponse.json({ error: "One or more actions changed and can no longer be approved." }, { status: 409 });
    }

    const approved = await client.query(
      "update pulse_private.actions set status='approved',approved_at=now() where task_id=$1 and id=any($2::uuid[]) and status='proposed' returning id",
      [taskId, input.actionIds]
    );
    await client.query(
      "update pulse_private.actions set status='rejected' where task_id=$1 and status='proposed'",
      [taskId]
    );
    await client.query("update pulse_private.tasks set status='queued',updated_at=now() where id=$1", [taskId]);
    await client.query(
      "insert into pulse_private.task_events(task_id,event_type,detail) values($1,'actions_approved',$2::jsonb)",
      [taskId, JSON.stringify({ actionIds: input.actionIds })]
    );
    await client.query("commit");
    void sendLiveActivityUpdate("workspace", "Approved work is queued on your device.").catch(() => {});
    return NextResponse.json({ approved: approved.rows.map(row => row.id) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    await client.query("rollback");
    return NextResponse.json({ error: "Approval could not be saved. No actions were approved." }, { status: 503 });
  } finally {
    client.release();
  }
}

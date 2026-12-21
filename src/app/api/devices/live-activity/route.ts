import { NextRequest, NextResponse } from "next/server";
import { authenticateDevice } from "@/lib/device-auth";
import { getPool } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const device = await authenticateDevice(request);
  if (!device) return NextResponse.json({ error: "Invalid device credential." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid Live Activity token." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid Live Activity token." }, { status: 400 });
  const input = body as { activityId?: unknown; pushToken?: unknown; taskId?: unknown };
  if (typeof input.activityId !== "string" || input.activityId.length < 1 || input.activityId.length > 256 ||
      typeof input.pushToken !== "string" || !/^[0-9a-f]{64,512}$/i.test(input.pushToken) ||
      (input.taskId !== undefined && (typeof input.taskId !== "string" || !/^[0-9a-f-]{36}$/i.test(input.taskId)))) {
    return NextResponse.json({ error: "Invalid Live Activity token." }, { status: 400 });
  }
  try {
    await getPool().query(
      "insert into pulse_private.device_live_activities(device_id,activity_id,push_token,task_id) values($1,$2,$3,$4) " +
      "on conflict(activity_id) do update set device_id=excluded.device_id,push_token=excluded.push_token,task_id=excluded.task_id,updated_at=now(),revoked_at=null",
      [device.id, input.activityId, input.pushToken.toLowerCase(), input.taskId ?? null]
    );
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not register Live Activity updates." }, { status: 503 });
  }
}

export async function DELETE(request: NextRequest) {
  const device = await authenticateDevice(request);
  if (!device) return NextResponse.json({ error: "Invalid device credential." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const activityId = body && typeof body === "object" && "activityId" in body ? (body as { activityId?: unknown }).activityId : null;
  if (typeof activityId !== "string" || activityId.length > 256) return NextResponse.json({ error: "Invalid activity ID." }, { status: 400 });
  await getPool().query(
    "update pulse_private.device_live_activities set revoked_at=now(),updated_at=now() where device_id=$1 and activity_id=$2",
    [device.id, activityId]
  );
  return NextResponse.json({ ok: true });
}

import { NextRequest, NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { getPool } from "@/lib/db";
import { isValidSession } from "@/lib/session";

export const runtime = "nodejs";

export async function POST(request: NextRequest, context: { params: Promise<{ draftId: string }> }) {
  if (!await isValidSession(request.cookies.get("pulse_session")?.value, process.env.PULSE_SESSION_SECRET))
    return NextResponse.json({ error: "Sign in before approving external content." }, { status: 401 });
  const { draftId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(draftId)) return NextResponse.json({ error: "Draft not found." }, { status: 404 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Review the exact content before approval." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Review the exact content before approval." }, { status: 400 });
  const input = body as { content?: unknown; destination?: unknown; provider?: unknown };
  if (typeof input.content !== "string" || typeof input.destination !== "string" || typeof input.provider !== "string")
    return NextResponse.json({ error: "The full content, provider and destination must be confirmed." }, { status: 400 });

  const client = await getPool().connect();
  try {
    await client.query("begin");
    const found = await client.query(
      "select provider,destination,content,content_hash,status,expires_at from pulse_private.outbound_drafts where id=$1 and owner_id='workspace' for update",
      [draftId]
    );
    if (!found.rowCount || found.rows[0].status !== "draft" || new Date(found.rows[0].expires_at).getTime() <= Date.now()) {
      await client.query("rollback");
      return NextResponse.json({ error: "This draft is unavailable, expired or already reviewed." }, { status: 409 });
    }
    const draft = found.rows[0];
    const submittedHash = createHash("sha256").update(JSON.stringify({ provider: input.provider, destination: input.destination, content: input.content })).digest("hex");
    const expected = String(draft.content_hash);
    const exact = submittedHash.length === expected.length && timingSafeEqual(Buffer.from(submittedHash), Buffer.from(expected));
    if (!exact || input.provider !== draft.provider || input.destination !== draft.destination || input.content !== draft.content) {
      await client.query("rollback");
      return NextResponse.json({ error: "The content or destination changed. Review the updated draft and approve it again." }, { status: 409 });
    }
    await client.query(
      "update pulse_private.outbound_drafts set status='approved',approved_at=now(),approved_hash=content_hash where id=$1 and status='draft'",
      [draftId]
    );
    await client.query(
      "insert into pulse_private.task_events(task_id,event_type,detail) select id,'outbound_content_approved',$2::jsonb from pulse_private.tasks where false",
      [JSON.stringify({ draftId, provider: draft.provider, destination: draft.destination, contentHash: expected })]
    );
    await client.query("commit");
    return NextResponse.json({ id: draftId, status: "approved", contentHash: expected, externalActionExecuted: false }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    await client.query("rollback");
    return NextResponse.json({ error: "Approval could not be saved." }, { status: 503 });
  } finally {
    client.release();
  }
}

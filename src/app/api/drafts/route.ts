import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { outboundContentHash } from "@/lib/outbound-approval";
import { getPool } from "@/lib/db";
import { getIntegrationProvider } from "@/lib/integrations/catalog";
import { isValidSession } from "@/lib/session";

export const runtime = "nodejs";
const OWNER = "workspace";

export async function GET(request: NextRequest) {
  if (!await isValidSession(request.cookies.get("pulse_session")?.value, process.env.PULSE_SESSION_SECRET))
    return NextResponse.json({ error: "Sign in to view drafts." }, { status: 401 });
  try {
    const result = await getPool().query(
      "select id,provider,destination,content,status,content_hash,created_at,approved_at,expires_at " +
      "from pulse_private.outbound_drafts where owner_id=$1 order by created_at desc limit 100", [OWNER]
    );
    return NextResponse.json({ drafts: result.rows }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Drafts are temporarily unavailable. Apply the Pulse integrations migration." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  if (!await isValidSession(request.cookies.get("pulse_session")?.value, process.env.PULSE_SESSION_SECRET))
    return NextResponse.json({ error: "Sign in before preparing external content." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid draft." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid draft." }, { status: 400 });
  const input = body as { provider?: unknown; destination?: unknown; content?: unknown };
  if (typeof input.provider !== "string" || !getIntegrationProvider(input.provider) ||
      typeof input.destination !== "string" || !input.destination.trim() || input.destination.length > 500 ||
      typeof input.content !== "string" || !input.content.trim() || input.content.length > 20000)
    return NextResponse.json({ error: "Choose a supported provider, destination and non-empty content (up to 20,000 characters)." }, { status: 400 });
  const provider = getIntegrationProvider(input.provider)!;
  const content = input.content.trim();
  const destination = input.destination.trim();
  const contentHash = outboundContentHash({ provider: provider.id, destination, content });
  const id = randomUUID();
  try {
    const client = await getPool().connect();
    try {
      await client.query("begin");
      await client.query(
        "insert into pulse_private.outbound_drafts(id,owner_id,provider,destination,content,content_hash,status,expires_at) " +
        "values($1,$2,$3,$4,$5,$6,'draft',now()+interval '24 hours')",
        [id, OWNER, provider.id, destination, content, contentHash]
      );
      await client.query(
        "insert into pulse_private.outbound_draft_events(draft_id,event_type,detail) values($1,'created',$2::jsonb)",
        [id, JSON.stringify({ provider: provider.id, destination, contentHash })]
      );
      await client.query("commit");
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
    return NextResponse.json({ id, provider: provider.id, destination, content, contentHash, status: "draft", requiresApproval: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not save this draft. Apply the Pulse integrations migration first." }, { status: 503 });
  }
}

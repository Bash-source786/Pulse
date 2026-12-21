import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getPool } from "@/lib/db";
import { getIntegrationProvider } from "@/lib/integrations/catalog";
import { isValidSession } from "@/lib/session";
import { generateSocialDraft } from "@/lib/social-draft";
import { outboundContentHash } from "@/lib/outbound-approval";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  if (!await isValidSession(request.cookies.get("pulse_session")?.value, process.env.PULSE_SESSION_SECRET))
    return NextResponse.json({ error: "Sign in before preparing content." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid draft request." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid draft request." }, { status: 400 });
  const input = body as { provider?: unknown; destination?: unknown; goal?: unknown; context?: unknown };
  if (typeof input.provider !== "string" || !getIntegrationProvider(input.provider) ||
      typeof input.destination !== "string" || !input.destination.trim() || input.destination.length > 500 ||
      typeof input.goal !== "string" || !input.goal.trim() || input.goal.length > 4000 ||
      (input.context !== undefined && (typeof input.context !== "string" || input.context.length > 8000)))
    return NextResponse.json({ error: "Provide a provider, destination and goal. Context is limited to 8,000 characters." }, { status: 400 });
  try {
    const generated = await generateSocialDraft({
      provider: input.provider,
      destination: input.destination.trim(),
      goal: input.goal.trim(),
      context: typeof input.context === "string" ? input.context : undefined
    });
    const content = generated.content.trim();
    const hash = outboundContentHash({ provider: input.provider, destination: input.destination.trim(), content });
    const id = randomUUID();
    const client = await getPool().connect();
    try {
      await client.query("begin");
      await client.query(
        "insert into pulse_private.outbound_drafts(id,owner_id,provider,destination,content,content_hash,status,expires_at) " +
        "values($1,'workspace',$2,$3,$4,$5,'draft',now()+interval '24 hours')",
        [id, input.provider, input.destination.trim(), content, hash]
      );
      await client.query(
        "insert into pulse_private.outbound_draft_events(draft_id,event_type,detail) values($1,'created',$2::jsonb)",
        [id, JSON.stringify({ provider: input.provider, destination: input.destination.trim(), contentHash: hash, generatedBy: "pulse-ai" })]
      );
      await client.query("commit");
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
    return NextResponse.json({ id, provider: input.provider, destination: input.destination.trim(), content, notes: generated.notes, missingInformation: generated.missingInformation, status: "draft", requiresApproval: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Pulse could not prepare that draft." }, { status: 503 });
  }
}

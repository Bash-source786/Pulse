import { NextRequest, NextResponse } from "next/server";
import { INTEGRATION_CATALOG } from "@/lib/integrations/catalog";
import { isValidSession } from "@/lib/session";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const valid = await isValidSession(request.cookies.get("pulse_session")?.value, process.env.PULSE_SESSION_SECRET);
  if (!valid) return NextResponse.json({ error: "Sign in to view your integrations." }, { status: 401 });
  return NextResponse.json({
    providers: INTEGRATION_CATALOG.map(provider => ({ ...provider, connected: false })),
    note: "A catalogue entry is not a connected account. OAuth adapters, provider credentials and platform approvals must be configured before an integration can be used."
  }, { headers: { "Cache-Control": "no-store" } });
}

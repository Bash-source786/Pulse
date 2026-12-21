import { NextRequest, NextResponse } from "next/server";
import { INTEGRATION_CATALOG } from "@/lib/integrations/catalog";
import { isValidSession } from "@/lib/session";
import { getPool } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const valid = await isValidSession(request.cookies.get("pulse_session")?.value, process.env.PULSE_SESSION_SECRET);
  if (!valid) return NextResponse.json({ error: "Sign in to view your integrations." }, { status: 401 });
  try {
    const result = await getPool().query(
      "select provider,display_name,status,scopes from pulse_private.integrations where owner_id='workspace' and revoked_at is null"
    );
    const connected = new Map(result.rows.map(row => [String(row.provider), row]));
    return NextResponse.json({
      providers: INTEGRATION_CATALOG.map(provider => {
        const account = connected.get(provider.id);
        return { ...provider, connected: account?.status === "connected", displayName: account?.display_name ?? null, grantedScopes: account?.scopes ?? [] };
      }),
      note: "A catalogue entry is not a connected account. Provider-specific OAuth adapters, credentials and platform approvals are required."
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({
      providers: INTEGRATION_CATALOG.map(provider => ({ ...provider, connected: false, displayName: null, grantedScopes: [] })),
      note: "The provider catalogue is available, but connection status is unavailable until the Pulse integrations migration is applied."
    }, { headers: { "Cache-Control": "no-store" } });
  }
}

import { createHash, randomBytes } from "node:crypto";
import { getPool } from "./db";

export function createDeviceSecret(): string {
  return randomBytes(32).toString("base64url");
}

export function hashDeviceSecret(secret: string): string {
  return createHash("sha256").update(secret).digest("hex");
}

export function extractBearerToken(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  const match = authorization?.match(/^Bearer\s+([^\s]+)$/i);
  return match?.[1] ?? null;
}

export async function authenticateDevice(request: Request) {
  const secret = extractBearerToken(request);
  if (!secret || secret.length < 32 || secret.length > 256) return null;

  const result = await getPool().query(
    "select id,owner_id,platform from pulse_private.devices where token_hash=$1 and revoked_at is null limit 1",
    [hashDeviceSecret(secret)]
  );
  if (!result.rowCount) return null;

  const device = result.rows[0] as { id: string; owner_id: string; platform: "android" | "ios" };
  await getPool().query("update pulse_private.devices set last_seen_at=now() where id=$1", [device.id]);
  return device;
}

import { createSign } from "node:crypto";
import { getPool } from "@/lib/db";

let cachedProviderToken: { value: string; issuedAt: number } | null = null;

function providerToken(): string | null {
  const keyId = process.env.PULSE_APNS_KEY_ID;
  const teamId = process.env.PULSE_APNS_TEAM_ID;
  const privateKey = process.env.PULSE_APNS_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!keyId || !teamId || !privateKey) return null;
  const now = Math.floor(Date.now() / 1000);
  if (cachedProviderToken && now - cachedProviderToken.issuedAt < 45 * 60) return cachedProviderToken.value;
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned = encode({ alg: "ES256", kid: keyId }) + "." + encode({ iss: teamId, iat: now });
  const signer = createSign("SHA256");
  signer.update(unsigned);
  signer.end();
  const signature = signer.sign({ key: privateKey, dsaEncoding: "ieee-p1363" }).toString("base64url");
  const value = unsigned + "." + signature;
  cachedProviderToken = { value, issuedAt: now };
  return value;
}

export async function sendLiveActivityUpdate(
  ownerId: string,
  detail: string,
  isPaused = false
): Promise<void> {
  const token = providerToken();
  if (!token) return;
  const result = await getPool().query(
    "select la.push_token from pulse_private.device_live_activities la " +
    "join pulse_private.devices d on d.id=la.device_id " +
    "where d.owner_id=$1 and d.revoked_at is null and la.revoked_at is null",
    [ownerId]
  );
  const host = process.env.PULSE_APNS_ENVIRONMENT === "sandbox" ? "https://api.sandbox.push.apple.com" : "https://api.push.apple.com";
  const payload = {
    aps: {
      timestamp: Math.floor(Date.now() / 1000),
      event: "update",
      "stale-date": Math.floor(Date.now() / 1000) + 3600,
      "content-state": { detail: detail.slice(0, 180), isPaused, updatedAt: new Date().toISOString() }
    }
  };
  await Promise.allSettled(result.rows.map(async row => {
    const response = await fetch(host + "/3/device/" + row.push_token, {
      method: "POST",
      headers: {
        authorization: "bearer " + token,
        "apns-topic": "inc.pulse.operator.push-type.liveactivity",
        "apns-push-type": "liveactivity",
        "apns-priority": "10",
        "content-type": "application/json"
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000)
    });
    if (response.status === 410) {
      await getPool().query(
        "update pulse_private.device_live_activities set revoked_at=now(),updated_at=now() where push_token=$1",
        [row.push_token]
      );
    }
  }));
}

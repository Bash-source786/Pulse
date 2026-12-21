import { createHash, timingSafeEqual } from "node:crypto";

export type OutboundContent = { provider: string; destination: string; content: string };

export function outboundContentHash(value: OutboundContent): string {
  return createHash("sha256").update(JSON.stringify({
    provider: value.provider,
    destination: value.destination,
    content: value.content
  })).digest("hex");
}

export function exactOutboundContentMatch(expectedHash: string, value: OutboundContent): boolean {
  const actual = outboundContentHash(value);
  return /^[0-9a-f]{64}$/i.test(expectedHash) &&
    timingSafeEqual(Buffer.from(actual, "hex"), Buffer.from(expectedHash, "hex"));
}

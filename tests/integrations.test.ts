import test from "node:test";
import assert from "node:assert/strict";
import { exactOutboundContentMatch, outboundContentHash } from "../src/lib/outbound-approval";
import { INTEGRATION_CATALOG, getIntegrationProvider } from "../src/lib/integrations/catalog";

test("outbound approval binds provider, destination and exact content", () => {
  const approved = { provider: "x", destination: "@example", content: "A carefully reviewed post." };
  const hash = outboundContentHash(approved);
  assert.equal(exactOutboundContentMatch(hash, approved), true);
  assert.equal(exactOutboundContentMatch(hash, { ...approved, content: "Edited after approval." }), false);
  assert.equal(exactOutboundContentMatch(hash, { ...approved, destination: "@someone-else" }), false);
  assert.equal(exactOutboundContentMatch(hash, { ...approved, provider: "linkedin" }), false);
});

test("invalid or malformed approval fingerprints are rejected", () => {
  const content = { provider: "reddit", destination: "r/example", content: "Draft" };
  assert.equal(exactOutboundContentMatch("not-a-hash", content), false);
  assert.equal(exactOutboundContentMatch("0".repeat(64), content), false);
});

test("social and productivity providers are catalogued without claiming they are connected", () => {
  assert.ok(getIntegrationProvider("instagram"));
  assert.ok(getIntegrationProvider("linkedin"));
  assert.ok(getIntegrationProvider("tiktok"));
  assert.ok(getIntegrationProvider("youtube"));
  assert.ok(getIntegrationProvider("reddit"));
  assert.ok(getIntegrationProvider("discord"));
  assert.ok(INTEGRATION_CATALOG.every(provider => provider.status === "catalog_only" || provider.status === "device_only"));
});

import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { decryptIntegrationToken, encryptIntegrationToken } from "../src/lib/integrations/token-vault";

test("integration tokens round-trip with authenticated encryption", () => {
  const key = randomBytes(32);
  const encrypted = encryptIntegrationToken("secret-refresh-token", key, "workspace:linkedin");
  assert.notEqual(encrypted.ciphertext, "secret-refresh-token");
  assert.equal(decryptIntegrationToken(encrypted, key, "workspace:linkedin"), "secret-refresh-token");
});

test("integration token decryption rejects a different owner/provider context", () => {
  const key = randomBytes(32);
  const encrypted = encryptIntegrationToken("secret-access-token", key, "workspace:instagram");
  assert.throws(() => decryptIntegrationToken(encrypted, key, "other-user:instagram"));
});

test("integration token encryption rejects invalid keys", () => {
  assert.throws(() => encryptIntegrationToken("token", randomBytes(16), "workspace:x"));
});

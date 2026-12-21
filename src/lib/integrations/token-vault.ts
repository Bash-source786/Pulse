import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export type EncryptedIntegrationToken = {
  ciphertext: string;
  iv: string;
  tag: string;
};

function validateKey(key: Buffer): void {
  if (key.length !== 32) throw new Error("Integration encryption key must be exactly 32 bytes.");
}

export function encryptIntegrationToken(token: string, key: Buffer, context: string): EncryptedIntegrationToken {
  validateKey(key);
  if (!token || token.length > 16384 || !context || context.length > 512) throw new Error("Invalid integration token payload.");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(context, "utf8"));
  const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return { ciphertext: ciphertext.toString("base64"), iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64") };
}

export function decryptIntegrationToken(value: EncryptedIntegrationToken, key: Buffer, context: string): string {
  validateKey(key);
  if (!context || context.length > 512) throw new Error("Invalid integration token context.");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(value.iv, "base64"));
  decipher.setAAD(Buffer.from(context, "utf8"));
  decipher.setAuthTag(Buffer.from(value.tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(value.ciphertext, "base64")), decipher.final()]).toString("utf8");
}

export function integrationEncryptionKeyFromEnvironment(): Buffer {
  const raw = process.env.PULSE_INTEGRATION_ENCRYPTION_KEY;
  if (!raw) throw new Error("PULSE_INTEGRATION_ENCRYPTION_KEY is not configured.");
  const key = Buffer.from(raw, "base64");
  validateKey(key);
  return key;
}

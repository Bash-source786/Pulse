import test from "node:test";
import assert from "node:assert/strict";
import { extractBearerToken } from "../src/lib/device-auth";
import { validateCapabilityManifest } from "../src/lib/capability-registry";
import { validateTaskPlan } from "../src/lib/task-planner";
import { classifyAction } from "../src/lib/action-policy";

const manifest = {
  deviceId: "device-12345678",
  platform: "android" as const,
  appVersion: "0.1.0",
  reportedAt: "2026-12-21T12:00:00.000Z",
  capabilities: [
    {
      id: "open-whatsapp",
      platform: "android" as const,
      appId: "com.whatsapp",
      label: "Open WhatsApp",
      operations: ["app.open"],
      status: "available" as const
    },
    {
      id: "screen-access",
      platform: "android" as const,
      label: "Screen navigation",
      operations: ["screen.inspect", "ui.back", "ui.scroll", "ui.click_text", "ui.set_text"],
      status: "available" as const
    }
  ]
};

test("device bearer parsing accepts standard Authorization headers", () => {
  assert.equal(extractBearerToken(new Request("https://pulse.example", {
    headers: { Authorization: "Bearer abc123" }
  })), "abc123");
  assert.equal(extractBearerToken(new Request("https://pulse.example", {
    headers: { Authorization: "bearer abc123" }
  })), "abc123");
});

test("device bearer parsing rejects malformed and empty credentials", () => {
  assert.equal(extractBearerToken(new Request("https://pulse.example", {
    headers: { Authorization: "Basic abc123" }
  })), null);
  assert.equal(extractBearerToken(new Request("https://pulse.example", {
    headers: { Authorization: "Bearer " }
  })), null);
  assert.equal(extractBearerToken(new Request("https://pulse.example", {
    headers: { Authorization: "Bearer abc 123" }
  })), null);
});

test("capability validation accepts the native Android operations", () => {
  const result = validateCapabilityManifest(manifest);
  assert.ok(result);
  assert.ok(result.capabilities.some(cap => cap.operations.includes("ui.click_text")));
  assert.ok(result.capabilities.some(cap => cap.operations.includes("ui.set_text")));
});

test("capability validation rejects unknown operations and duplicate capability IDs", () => {
  assert.equal(validateCapabilityManifest({
    ...manifest,
    capabilities: [{ ...manifest.capabilities[0], operations: ["shell.exec"] }]
  }), null);
  assert.equal(validateCapabilityManifest({
    ...manifest,
    capabilities: [manifest.capabilities[0], manifest.capabilities[0]]
  }), null);
});

test("task planner only retains operations supported by the stored device manifest", () => {
  const plan = validateTaskPlan({
    summary: "Open WhatsApp and inspect its current screen.",
    actions: [
      { operation: "app.open", packageName: "com.whatsapp", parameters: {}, reason: "Open the requested app." },
      { operation: "screen.inspect", parameters: {}, reason: "Inspect the visible screen." },
      { operation: "message.send", parameters: {}, reason: "Send a message." }
    ]
  }, manifest);
  assert.ok(plan);
  assert.deepEqual(plan.actions.map(action => action.operation), ["app.open", "screen.inspect"]);
  assert.match(plan.requiresUserInput ?? "", /not supported/i);
});

test("task planner queues nothing when no device capability has been verified", () => {
  const plan = validateTaskPlan({
    summary: "Open WhatsApp.",
    actions: [{ operation: "app.open", packageName: "com.whatsapp", parameters: {}, reason: "Open app." }]
  }, null);
  assert.ok(plan);
  assert.equal(plan.actions.length, 0);
  assert.match(plan.requiresUserInput ?? "", /not supported/i);
});

test("screen inspection and UI mutations are classified as sensitive", () => {
  assert.equal(classifyAction("screen.inspect"), "privacy");
  assert.equal(classifyAction("ui.click_text"), "destructive");
  assert.equal(classifyAction("ui.set_text"), "destructive");
});

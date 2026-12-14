import { createHash } from "node:crypto";

export type ActionRisk = "read_only" | "reversible" | "communication" | "financial" | "destructive" | "privacy" | "unknown";
export type ProposedDeviceAction = {
  taskId: string;
  deviceId: string;
  capabilityId: string;
  packageName?: string;
  operation: string;
  parameters: Record<string, unknown>;
  expiresAt: number;
};
export type ActionApproval = { approved: true; fingerprint: string; approvedAt: number };

const OPERATION_RISK: Record<string, ActionRisk> = {
  "app.list": "read_only",
  "screen.inspect": "read_only",
  "screen.find": "read_only",
  "calendar.read": "read_only",
  "contacts.search": "read_only",
  "files.search": "read_only",
  "email.read": "read_only",
  "app.open": "reversible",
  "ui.click_text": "reversible",
  "ui.set_text": "reversible",
  "ui.scroll": "reversible",
  "ui.back": "reversible",
  "draft.create": "reversible",
  "message.send": "communication",
  "email.send": "communication",
  "social.publish": "communication",
  "call.place": "communication",
  "purchase.submit": "financial",
  "payment.transfer": "financial",
  "subscription.start": "financial",
  "file.delete": "destructive",
  "message.delete": "destructive",
  "settings.change": "destructive",
  "file.share": "privacy",
  "data.export": "privacy"
};

export function classifyAction(operation: string): ActionRisk {
  return OPERATION_RISK[operation] ?? "unknown";
}

export function actionFingerprint(action: ProposedDeviceAction): string {
  const canonical = JSON.stringify({
    taskId: action.taskId,
    deviceId: action.deviceId,
    capabilityId: action.capabilityId,
    packageName: action.packageName ?? null,
    operation: action.operation,
    parameters: action.parameters,
    expiresAt: action.expiresAt
  });
  return createHash("sha256").update(canonical).digest("hex");
}

export function evaluateAction(
  action: ProposedDeviceAction,
  approval?: ActionApproval,
  now = Date.now()
): { decision: "allow" | "require_approval" | "deny"; risk: ActionRisk; reason: string; fingerprint: string } {
  const risk = classifyAction(action.operation);
  const fingerprint = actionFingerprint(action);
  if (!action.taskId || !action.deviceId || !action.capabilityId || !action.operation) {
    return { decision: "deny", risk, reason: "The action is missing required identity fields.", fingerprint };
  }
  if (!Number.isFinite(action.expiresAt) || action.expiresAt <= now) {
    return { decision: "deny", risk, reason: "The action proposal has expired.", fingerprint };
  }
  if (risk === "unknown") {
    return { decision: "deny", risk, reason: "Unknown operations are denied by default.", fingerprint };
  }
  if (["communication", "financial", "destructive", "privacy"].includes(risk)) {
    const validApproval = approval?.approved === true
      && approval.fingerprint === fingerprint
      && Number.isFinite(approval.approvedAt)
      && approval.approvedAt <= now
      && now - approval.approvedAt <= 5 * 60 * 1000;
    if (!validApproval) {
      return { decision: "require_approval", risk, reason: "This action requires recent approval bound to its exact parameters.", fingerprint };
    }
  }
  return { decision: "allow", risk, reason: "The action passed the server-side risk policy.", fingerprint };
}

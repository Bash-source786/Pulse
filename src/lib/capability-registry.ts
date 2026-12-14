export type CapabilityStatus = "available" | "permission_required" | "restricted" | "unavailable" | "unknown";
export type CapabilityDescriptor = {
  id: string;
  platform: "android" | "ios" | "web";
  appId?: string;
  label: string;
  operations: string[];
  status: CapabilityStatus;
  permission?: string;
  limitations?: string[];
  verifiedAt?: string;
};
export type DeviceCapabilityManifest = {
  deviceId: string;
  platform: "android" | "ios";
  appVersion: string;
  reportedAt: string;
  capabilities: CapabilityDescriptor[];
};

const ALLOWED_OPERATIONS = new Set([
  "app.list", "app.open", "screen.inspect", "screen.find", "ui.scroll", "ui.back",
  "draft.create", "calendar.read", "contacts.search", "files.search", "email.read",
  "message.send", "email.send", "social.publish", "call.place", "purchase.submit",
  "payment.transfer", "subscription.start", "file.delete", "message.delete",
  "settings.change", "file.share", "data.export"
]);

export function validateCapabilityManifest(value: unknown): DeviceCapabilityManifest | null {
  if (!value || typeof value !== "object") return null;
  const manifest = value as Partial<DeviceCapabilityManifest>;
  if (typeof manifest.deviceId !== "string" || manifest.deviceId.length < 8 || manifest.deviceId.length > 128) return null;
  if (manifest.platform !== "android" && manifest.platform !== "ios") return null;
  if (typeof manifest.appVersion !== "string" || typeof manifest.reportedAt !== "string" || !Array.isArray(manifest.capabilities)) return null;
  if (manifest.capabilities.length > 500) return null;
  const capabilities: CapabilityDescriptor[] = [];
  for (const item of manifest.capabilities) {
    if (!item || typeof item !== "object") return null;
    const cap = item as CapabilityDescriptor;
    if (typeof cap.id !== "string" || typeof cap.label !== "string" || !Array.isArray(cap.operations)) return null;
    if (!["available", "permission_required", "restricted", "unavailable", "unknown"].includes(cap.status)) return null;
    if (cap.operations.length > 100 || cap.operations.some(op => typeof op !== "string" || !ALLOWED_OPERATIONS.has(op))) return null;
    if (cap.platform !== manifest.platform && cap.platform !== "web") return null;
    capabilities.push({
      id: cap.id.slice(0, 128), platform: cap.platform, appId: typeof cap.appId === "string" ? cap.appId.slice(0, 256) : undefined,
      label: cap.label.slice(0, 160), operations: [...new Set(cap.operations)], status: cap.status,
      permission: typeof cap.permission === "string" ? cap.permission.slice(0, 160) : undefined,
      limitations: Array.isArray(cap.limitations) ? cap.limitations.filter((x): x is string => typeof x === "string").slice(0, 20).map(x => x.slice(0, 300)) : undefined,
      verifiedAt: typeof cap.verifiedAt === "string" ? cap.verifiedAt : undefined
    });
  }
  return { deviceId: manifest.deviceId, platform: manifest.platform, appVersion: manifest.appVersion, reportedAt: manifest.reportedAt, capabilities };
}

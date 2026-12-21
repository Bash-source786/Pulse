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

// This is the operation vocabulary accepted from clients. Actual execution is
// additionally gated by the server's per-device capability manifest.
const ALLOWED_OPERATIONS = new Set([
  "app.open", "screen.inspect", "ui.scroll", "ui.back", "ui.click_text", "ui.set_text",
  "screen.find", "draft.create", "calendar.read", "contacts.search", "files.search",
  "email.read", "message.send", "email.send", "social.publish", "call.place",
  "purchase.submit", "payment.transfer", "subscription.start", "file.delete",
  "message.delete", "settings.change", "file.share", "data.export"
]);

export function validateCapabilityManifest(value: unknown): DeviceCapabilityManifest | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const manifest = value as Partial<DeviceCapabilityManifest>;
  if (typeof manifest.deviceId !== "string" || manifest.deviceId.length < 8 || manifest.deviceId.length > 128) return null;
  if (manifest.platform !== "android" && manifest.platform !== "ios") return null;
  if (typeof manifest.appVersion !== "string" || manifest.appVersion.length > 64) return null;
  if (typeof manifest.reportedAt !== "string" || !Number.isFinite(Date.parse(manifest.reportedAt))) return null;
  if (!Array.isArray(manifest.capabilities) || manifest.capabilities.length > 500) return null;

  const capabilities: CapabilityDescriptor[] = [];
  const seen = new Set<string>();
  for (const item of manifest.capabilities) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const cap = item as CapabilityDescriptor;
    if (typeof cap.id !== "string" || !cap.id.trim() || cap.id.length > 128 ||
        typeof cap.label !== "string" || !cap.label.trim() || cap.label.length > 160 ||
        !Array.isArray(cap.operations)) return null;
    if (seen.has(cap.id)) return null;
    seen.add(cap.id);
    if (!["available", "permission_required", "restricted", "unavailable", "unknown"].includes(cap.status)) return null;
    if (cap.operations.length > 100 || cap.operations.some(op => typeof op !== "string" || !ALLOWED_OPERATIONS.has(op))) return null;
    if (cap.platform !== manifest.platform && cap.platform !== "web") return null;
    if (cap.appId !== undefined && (typeof cap.appId !== "string" || cap.appId.length > 256)) return null;
    capabilities.push({
      id: cap.id,
      platform: cap.platform,
      appId: typeof cap.appId === "string" ? cap.appId : undefined,
      label: cap.label,
      operations: [...new Set(cap.operations)],
      status: cap.status,
      permission: typeof cap.permission === "string" ? cap.permission.slice(0, 160) : undefined,
      limitations: Array.isArray(cap.limitations)
        ? cap.limitations.filter((x): x is string => typeof x === "string").slice(0, 20).map(x => x.slice(0, 300))
        : undefined,
      verifiedAt: typeof cap.verifiedAt === "string" && Number.isFinite(Date.parse(cap.verifiedAt)) ? cap.verifiedAt : undefined
    });
  }
  return {
    deviceId: manifest.deviceId,
    platform: manifest.platform,
    appVersion: manifest.appVersion,
    reportedAt: manifest.reportedAt,
    capabilities
  };
}

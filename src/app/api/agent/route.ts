import { NextRequest, NextResponse } from "next/server";
import { submitToAgent } from "@/lib/agent";
import { validateCapabilityManifest } from "@/lib/capability-registry";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET() {
  const configured = Boolean((process.env.PULSE_MODEL_API_URL || process.env.TETHER_MODEL_API_URL) && (process.env.PULSE_MODEL_API_KEY || process.env.TETHER_MODEL_API_KEY));
  return NextResponse.json({ configured, engine: "pulse-native-agent" }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ status: "failed", error: "Send a valid JSON request." }, { status: 400 }); }
  const task = typeof body === "object" && body !== null && "task" in body ? (body as { task?: unknown }).task : undefined;
  const history = typeof body === "object" && body !== null && "history" in body ? (body as { history?: unknown }).history : [];
  const rawCapabilities = typeof body === "object" && body !== null && "deviceCapabilities" in body ? (body as { deviceCapabilities?: unknown }).deviceCapabilities : undefined;
  const validatedCapabilities = rawCapabilities === undefined ? null : validateCapabilityManifest(rawCapabilities);
  if (rawCapabilities !== undefined && validatedCapabilities === null) return NextResponse.json({ status: "failed", error: "The device capability manifest is invalid." }, { status: 400 });
  const deviceCapabilities = validatedCapabilities ?? undefined;
  if (typeof task !== "string" || !task.trim()) return NextResponse.json({ status: "failed", error: "Enter a task first." }, { status: 400 });
  if (task.length > 4000) return NextResponse.json({ status: "failed", error: "Tasks must be 4,000 characters or fewer." }, { status: 400 });
  const safeHistory = Array.isArray(history) ? history.filter((item): item is { role: "user" | "assistant"; content: string } => typeof item === "object" && item !== null && ((item as { role?: unknown }).role === "user" || (item as { role?: unknown }).role === "assistant") && typeof (item as { content?: unknown }).content === "string").slice(-12) : [];
  const result = await submitToAgent(task.trim(), safeHistory, deviceCapabilities);
  const status = result.status === "completed" ? 200 : result.status === "not_configured" ? 503 : 502;
  return NextResponse.json(result, { status, headers: { "Cache-Control": "no-store" } });
}

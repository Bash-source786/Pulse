import { NextRequest, NextResponse } from "next/server";
import { submitToAgent } from "@/lib/agent";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a valid JSON request." }, { status: 400 });
  }

  const task = typeof body === "object" && body !== null && "task" in body
    ? (body as { task?: unknown }).task
    : undefined;
  if (typeof task !== "string" || !task.trim()) {
    return NextResponse.json({ error: "Enter a task first." }, { status: 400 });
  }
  if (task.length > 4000) {
    return NextResponse.json({ error: "Tasks must be 4,000 characters or fewer." }, { status: 400 });
  }

  const result = await submitToAgent(task.trim());
  const status = result.status === "completed" ? 200 : result.status === "not_configured" ? 503 : 502;
  return NextResponse.json(result, { status });
}

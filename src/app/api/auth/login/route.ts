import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createSessionToken } from "@/lib/session";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const expected = (process.env.PULSE_ACCESS_PASSWORD || process.env.TETHER_ACCESS_PASSWORD);
  const secret = (process.env.PULSE_SESSION_SECRET || process.env.TETHER_SESSION_SECRET);
  if (!expected || !secret) return NextResponse.json({ error: "Private access has not been configured." }, { status: 503 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Send a valid request." }, { status: 400 }); }
  const password = typeof body === "object" && body !== null && "password" in body ? (body as { password?: unknown }).password : undefined;
  if (typeof password !== "string" || password.length > 256) return NextResponse.json({ error: "Enter your access password." }, { status: 400 });
  const supplied = Buffer.from(password);
  const configured = Buffer.from(expected);
  const matches = supplied.length === configured.length && timingSafeEqual(supplied, configured);
  if (!matches) return NextResponse.json({ error: "That password is not correct." }, { status: 401 });
  const token = await createSessionToken(secret);
  const response = NextResponse.json({ ok: true, token });
  response.cookies.set("pulse_session", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
  return response;
}

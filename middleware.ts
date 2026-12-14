import { NextRequest, NextResponse } from "next/server";
import { isValidSession } from "./src/lib/session";

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const secret = (process.env.PULSE_SESSION_SECRET || process.env.TETHER_SESSION_SECRET);
  const passwordConfigured = Boolean((process.env.PULSE_ACCESS_PASSWORD || process.env.TETHER_ACCESS_PASSWORD));
  const isSetup = path === "/setup";
  const isLogin = path === "/login";
  const isLoginApi = path === "/api/auth/login";
  const isDeviceQueueApi = path === "/api/devices/tasks" || path === "/api/devices/capabilities";
  if (isDeviceQueueApi) return NextResponse.next();

  if (!secret || !passwordConfigured) {
    if (isSetup) return NextResponse.next();
    return NextResponse.redirect(new URL("/setup", request.url));
  }
  if (isSetup) return NextResponse.redirect(new URL("/login", request.url));
  if (isLoginApi) return NextResponse.next();

  const bearer = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  const token = request.cookies.get("pulse_session")?.value || bearer;
  const valid = await isValidSession(token, secret);

  if (isLogin) return valid ? NextResponse.redirect(new URL("/", request.url)) : NextResponse.next();
  if (!valid && path.startsWith("/api/")) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!valid) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", path);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|manifest.webmanifest|sw.js|robots.txt|sitemap.xml).*)"],
};

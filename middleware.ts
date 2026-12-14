import { NextRequest, NextResponse } from "next/server";
import { isValidSession } from "./src/lib/session";

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const secret = process.env.TETHER_SESSION_SECRET;
  const passwordConfigured = Boolean(process.env.TETHER_ACCESS_PASSWORD);
  const isSetup = path === "/setup";
  const isLogin = path === "/login";
  const isLoginApi = path === "/api/auth/login";

  if (!secret || !passwordConfigured) {
    if (isSetup) return NextResponse.next();
    return NextResponse.redirect(new URL("/setup", request.url));
  }

  if (isSetup) return NextResponse.redirect(new URL("/login", request.url));
  if (isLoginApi) return NextResponse.next();

  const token = request.cookies.get("tether_session")?.value;
  const valid = await isValidSession(token, secret);

  if (isLogin) {
    return valid ? NextResponse.redirect(new URL("/", request.url)) : NextResponse.next();
  }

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

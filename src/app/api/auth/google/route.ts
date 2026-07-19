import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  authUrl,
  googleConfigured,
  makeState,
  GOOGLE_STATE_COOKIE,
} from "@/lib/auth/google";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  if (!googleConfigured()) {
    return NextResponse.redirect(
      new URL("/login?error=google_unconfigured", req.nextUrl.origin)
    );
  }
  const state = makeState();
  cookies().set(GOOGLE_STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  return NextResponse.redirect(authUrl(req.nextUrl.origin, state));
}

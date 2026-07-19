import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  githubAuthUrl,
  githubOauthConfigured,
  makeGithubState,
  GITHUB_STATE_COOKIE,
} from "@/lib/auth/githubOauth";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  if (!githubOauthConfigured()) {
    return NextResponse.redirect(
      new URL("/login?error=github_unconfigured", req.nextUrl.origin)
    );
  }
  const state = makeGithubState();
  cookies().set(GITHUB_STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  return NextResponse.redirect(githubAuthUrl(req.nextUrl.origin, state));
}

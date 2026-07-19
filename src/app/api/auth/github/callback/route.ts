import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import {
  exchangeGithubCode,
  githubOauthConfigured,
  GITHUB_STATE_COOKIE,
} from "@/lib/auth/githubOauth";
import { signSession, setSessionCookie } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const fail = (reason: string) =>
    NextResponse.redirect(new URL(`/login?error=${reason}`, origin));

  if (!githubOauthConfigured()) return fail("github_unconfigured");

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const savedState = cookies().get(GITHUB_STATE_COOKIE)?.value;
  cookies().delete(GITHUB_STATE_COOKIE);

  if (!code || !state || state !== savedState) return fail("github_state");

  try {
    const profile = await exchangeGithubCode(code);

    let user = await prisma.user.findFirst({
      where: { OR: [{ githubId: profile.id }, { email: profile.email }] },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: profile.email,
          name: profile.name,
          image: profile.avatar,
          githubId: profile.id,
        },
      });
    } else if (!user.githubId) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          githubId: profile.id,
          image: user.image ?? profile.avatar,
          name: user.name ?? profile.name,
        },
      });
    }

    const token = await signSession({
      sub: user.id,
      email: user.email,
      name: user.name,
    });
    await setSessionCookie(token);

    return NextResponse.redirect(new URL("/app", origin));
  } catch {
    return fail("github_failed");
  }
}

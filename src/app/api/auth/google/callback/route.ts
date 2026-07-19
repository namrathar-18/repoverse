import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { exchangeCode, GOOGLE_STATE_COOKIE, googleConfigured } from "@/lib/auth/google";
import { signSession, setSessionCookie } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const fail = (reason: string) =>
    NextResponse.redirect(new URL(`/login?error=${reason}`, origin));

  if (!googleConfigured()) return fail("google_unconfigured");

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const savedState = cookies().get(GOOGLE_STATE_COOKIE)?.value;
  cookies().delete(GOOGLE_STATE_COOKIE);

  if (!code || !state || state !== savedState) return fail("google_state");

  try {
    const profile = await exchangeCode(code, origin);

    // Upsert by googleId first, then fall back to matching an existing email.
    let user = await prisma.user.findFirst({
      where: { OR: [{ googleId: profile.sub }, { email: profile.email }] },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: profile.email,
          name: profile.name,
          image: profile.picture,
          googleId: profile.sub,
        },
      });
    } else if (!user.googleId) {
      // Link Google to an existing (email/password) account.
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: profile.sub,
          image: user.image ?? profile.picture,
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
    return fail("google_failed");
  }
}

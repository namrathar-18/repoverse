// GitHub OAuth 2.0 helpers (no external SDK). Mirrors the Google flow.

import { randomBytes } from "node:crypto";

export const GITHUB_STATE_COOKIE = "repoverse_gh_state";

export function githubOauthConfigured(): boolean {
  return Boolean(
    process.env.GITHUB_OAUTH_CLIENT_ID && process.env.GITHUB_OAUTH_CLIENT_SECRET
  );
}

export function makeGithubState(): string {
  return randomBytes(16).toString("hex");
}

export function githubAuthUrl(origin: string, state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GITHUB_OAUTH_CLIENT_ID!,
    redirect_uri: `${origin}/api/auth/github/callback`,
    scope: "read:user user:email",
    state,
  });
  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

export interface GithubProfile {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
}

export async function exchangeGithubCode(code: string): Promise<GithubProfile> {
  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: new URLSearchParams({
      client_id: process.env.GITHUB_OAUTH_CLIENT_ID!,
      client_secret: process.env.GITHUB_OAUTH_CLIENT_SECRET!,
      code,
    }),
  });
  if (!tokenRes.ok) throw new Error("GitHub token exchange failed.");
  const { access_token } = (await tokenRes.json()) as { access_token?: string };
  if (!access_token) throw new Error("GitHub token exchange failed.");

  const headers = {
    Authorization: `Bearer ${access_token}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "RepoVerse",
  };

  const userRes = await fetch("https://api.github.com/user", { headers });
  if (!userRes.ok) throw new Error("GitHub profile fetch failed.");
  const u = (await userRes.json()) as {
    id: number;
    login: string;
    name: string | null;
    email: string | null;
    avatar_url: string | null;
  };

  let email = u.email;
  if (!email) {
    const emailRes = await fetch("https://api.github.com/user/emails", {
      headers,
    });
    if (emailRes.ok) {
      const emails = (await emailRes.json()) as Array<{
        email: string;
        primary: boolean;
        verified: boolean;
      }>;
      email =
        emails.find((e) => e.primary && e.verified)?.email ??
        emails.find((e) => e.verified)?.email ??
        null;
    }
  }
  if (!email) email = `${u.login}@users.noreply.github.com`;

  return {
    id: String(u.id),
    email: email.toLowerCase(),
    name: u.name ?? u.login,
    avatar: u.avatar_url,
  };
}

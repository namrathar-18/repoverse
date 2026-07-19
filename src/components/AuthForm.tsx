"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LogoMark } from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";

const OAUTH_ERRORS: Record<string, string> = {
  google_unconfigured: "Google sign-in isn't configured yet.",
  google_state: "Google sign-in expired — please try again.",
  google_failed: "Google sign-in failed. Please try again.",
  github_unconfigured: "GitHub sign-in isn't configured yet.",
  github_state: "GitHub sign-in expired — please try again.",
  github_failed: "GitHub sign-in failed. Please try again.",
};

function GithubIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.71-1.57 2.68-3.89 2.68-6.62Z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.02-3.7H.96v2.34A9 9 0 0 0 9 18Z" />
      <path fill="#FBBC05" d="M3.98 10.72a5.4 5.4 0 0 1 0-3.44V4.94H.96a9 9 0 0 0 0 8.12l3.02-2.34Z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.47.9 11.43 0 9 0A9 9 0 0 0 .96 4.94l3.02 2.34C4.68 5.16 6.66 3.58 9 3.58Z" />
    </svg>
  );
}

export default function AuthForm({
  mode,
  googleEnabled = false,
  githubEnabled = false,
}: {
  mode: "login" | "signup";
  googleEnabled?: boolean;
  githubEnabled?: boolean;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/app";
  const oauthError = params.get("error");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    oauthError ? OAUTH_ERRORS[oauthError] ?? "Sign-in failed." : null
  );

  const isSignup = mode === "signup";
  const googleHref = `/api/auth/google?next=${encodeURIComponent(next)}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isSignup ? { name, email, password } : { email, password }
        ),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-canvas px-4">
      <div className="aurora pointer-events-none absolute inset-0" />
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="relative w-full max-w-sm animate-rise">
        <Link
          href="/"
          className="mb-8 flex items-center justify-center gap-2 text-lg font-semibold"
        >
          <span className="text-accent">
            <LogoMark size={26} />
          </span>{" "}
          RepoVerse
        </Link>

        <div className="rounded-2xl border border-edge bg-panel/60 p-7 shadow-2xl">
          <h1 className="text-xl font-bold tracking-tight">
            {isSignup ? "Create your account" : "Welcome back"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {isSignup
              ? "Start exploring codebases in 3D — free."
              : "Sign in to your RepoVerse workspace."}
          </p>

          {(googleEnabled || githubEnabled) && (
            <>
              <div className="mt-6 space-y-2">
                {googleEnabled && (
                  <a
                    href={googleHref}
                    className="flex w-full items-center justify-center gap-3 rounded-lg border border-edge bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
                  >
                    <GoogleIcon />
                    Continue with Google
                  </a>
                )}
                {githubEnabled && (
                  <a
                    href="/api/auth/github"
                    className="flex w-full items-center justify-center gap-3 rounded-lg border border-[#24292f] bg-[#24292f] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1c2024]"
                  >
                    <GithubIcon />
                    Continue with GitHub
                  </a>
                )}
              </div>
              <div className="my-5 flex items-center gap-3 text-xs text-faint">
                <span className="h-px flex-1 bg-edge" />
                or {isSignup ? "sign up" : "sign in"} with email
                <span className="h-px flex-1 bg-edge" />
              </div>
            </>
          )}

          <form
            onSubmit={submit}
            className={`space-y-3 ${googleEnabled || githubEnabled ? "" : "mt-6"}`}
          >
            {isSignup && (
              <div>
                <label className="mb-1 block text-xs font-medium text-muted">
                  Name
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ada Lovelace"
                  autoComplete="name"
                  className="w-full rounded-lg border border-edge bg-surface-2 px-3 py-2 text-sm outline-none transition focus:border-accent focus:ring-1 focus:ring-accent/40"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">
                Email
              </label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                required
                placeholder="you@company.com"
                autoComplete="email"
                className="w-full rounded-lg border border-edge bg-surface-2 px-3 py-2 text-sm outline-none transition focus:border-accent focus:ring-1 focus:ring-accent/40"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">
                Password
              </label>
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                required
                minLength={8}
                placeholder={isSignup ? "At least 8 characters" : "••••••••"}
                autoComplete={isSignup ? "new-password" : "current-password"}
                className="w-full rounded-lg border border-edge bg-surface-2 px-3 py-2 text-sm outline-none transition focus:border-accent focus:ring-1 focus:ring-accent/40"
              />
            </div>
            {error && (
              <p className="rounded-lg border border-risk/40 bg-risk/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
            >
              {loading
                ? "Please wait…"
                : isSignup
                ? "Create account"
                : "Sign in"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-muted">
            {isSignup ? (
              <>
                Already have an account?{" "}
                <Link href="/login" className="text-accent hover:underline">
                  Sign in
                </Link>
              </>
            ) : (
              <>
                New to RepoVerse?{" "}
                <Link href="/signup" className="text-accent hover:underline">
                  Create an account
                </Link>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/app";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSignup = mode === "signup";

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
    <div className="flex min-h-screen items-center justify-center bg-ink px-4">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2 text-lg font-semibold">
          <span>🏙️</span> RepoVerse
        </Link>
        <div className="rounded-2xl border border-edge bg-panel/50 p-6">
          <h1 className="text-xl font-bold">
            {isSignup ? "Create your account" : "Welcome back"}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {isSignup
              ? "Start exploring codebases in 3D — free."
              : "Sign in to your RepoVerse workspace."}
          </p>

          <form onSubmit={submit} className="mt-6 space-y-3">
            {isSignup && (
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name"
                autoComplete="name"
                className="w-full rounded-lg border border-edge bg-black/40 px-3 py-2 text-sm outline-none focus:border-accent"
              />
            )}
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              required
              placeholder="you@company.com"
              autoComplete="email"
              className="w-full rounded-lg border border-edge bg-black/40 px-3 py-2 text-sm outline-none focus:border-accent"
            />
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              required
              minLength={8}
              placeholder={isSignup ? "Password (min 8 chars)" : "Password"}
              autoComplete={isSignup ? "new-password" : "current-password"}
              className="w-full rounded-lg border border-edge bg-black/40 px-3 py-2 text-sm outline-none focus:border-accent"
            />
            {error && (
              <p className="rounded-lg border border-risk/40 bg-risk/10 px-3 py-2 text-xs text-red-300">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-black disabled:opacity-50"
            >
              {loading
                ? "Please wait…"
                : isSignup
                ? "Create account"
                : "Sign in"}
            </button>
          </form>

          <p className="mt-4 text-center text-sm text-slate-400">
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

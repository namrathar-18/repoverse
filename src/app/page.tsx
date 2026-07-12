"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import type { RepoAnalysis } from "@/lib/types";
import Copilot from "@/components/Copilot";
import Inspector from "@/components/Inspector";
import ProgressOverlay from "@/components/ProgressOverlay";

// The 3D canvas is client-only and heavy — load it lazily.
const CityCanvas = dynamic(() => import("@/components/CityCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-slate-600">
      Loading city…
    </div>
  ),
});

const SHOWCASE = [
  { label: "expressjs/express", url: "https://github.com/expressjs/express" },
  { label: "sindresorhus/got", url: "https://github.com/sindresorhus/got" },
  { label: "pallets/flask", url: "https://github.com/pallets/flask" },
];

export default function Home() {
  const [url, setUrl] = useState("");
  const [analysis, setAnalysis] = useState<RepoAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<Set<string>>(new Set());

  async function analyze(target: string) {
    const value = target.trim();
    if (!value || loading) return;
    setError(null);
    setLoading(true);
    setPending(value.replace("https://github.com/", ""));
    setAnalysis(null);
    setSelected(null);
    setHighlight(new Set());
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: value }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed.");
      setAnalysis(data as RepoAnalysis);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed.");
    } finally {
      setLoading(false);
    }
  }

  const topLanguages = useMemo(() => {
    if (!analysis) return [];
    return Object.entries(analysis.stats.languages)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
  }, [analysis]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-ink text-slate-100">
      {/* ── header ── */}
      <header className="absolute left-0 right-0 top-0 z-20 flex items-center gap-3 border-b border-edge/60 bg-ink/70 px-4 py-2.5 backdrop-blur">
        <div className="flex items-center gap-2">
          <span className="text-lg">🏙️</span>
          <span className="font-semibold tracking-tight">RepoVerse</span>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            analyze(url);
          }}
          className="flex flex-1 items-center gap-2"
        >
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://github.com/owner/repo"
            className="w-full max-w-lg rounded-lg border border-edge bg-black/40 px-3 py-1.5 text-sm outline-none focus:border-accent"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-black disabled:opacity-50"
          >
            Build city
          </button>
        </form>
        {analysis && (
          <div className="hidden items-center gap-3 text-xs text-slate-400 md:flex">
            <span>{analysis.repo.fileCount} files</span>
            <span>{analysis.stats.totalLoc.toLocaleString()} LOC</span>
            <span>{analysis.edges.length} deps</span>
          </div>
        )}
      </header>

      {/* ── body ── */}
      <div className="absolute inset-0 top-[52px] flex">
        <section className="relative flex-1">
          {loading && <ProgressOverlay repo={pending} />}

          {!analysis && !loading && (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <h1 className="max-w-2xl text-3xl font-bold tracking-tight md:text-4xl">
                Your codebase as a living 3D city
              </h1>
              <p className="mt-3 max-w-xl text-slate-400">
                Paste any public GitHub repo. Buildings are files — height is
                complexity, heat is churn, red is risk. Then ask the copilot
                anything; it reads the real code and lights up the city.
              </p>
              {error && (
                <p className="mt-4 rounded-lg border border-risk/40 bg-risk/10 px-4 py-2 text-sm text-red-300">
                  {error}
                </p>
              )}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                <span className="text-xs text-slate-500">Try:</span>
                {SHOWCASE.map((s) => (
                  <button
                    key={s.url}
                    onClick={() => {
                      setUrl(s.url);
                      analyze(s.url);
                    }}
                    className="rounded-full border border-edge bg-black/30 px-3 py-1 text-xs text-slate-300 hover:border-accent/50 hover:text-white"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {analysis && (
            <>
              <CityCanvas
                layout={analysis.layout}
                edges={analysis.edges}
                highlight={highlight}
                selected={selected}
                onSelect={(p) => setSelected(p || null)}
              />
              {selected && (
                <Inspector
                  path={selected}
                  analysis={analysis}
                  onClose={() => setSelected(null)}
                />
              )}
              {/* legend */}
              <div className="glass absolute bottom-4 left-4 z-10 rounded-lg px-3 py-2 text-[11px] text-slate-400">
                <div className="flex items-center gap-4">
                  <span>▮ height = complexity</span>
                  <span className="text-amber-400">▮ heat = churn</span>
                  <span className="text-red-400">▮ red = risk</span>
                </div>
                {topLanguages.length > 0 && (
                  <div className="mt-1 text-slate-500">
                    {topLanguages.map(([l, n]) => `${l} ${n}`).join(" · ")}
                    {analysis.repo.truncated && " · (sampled)"}
                  </div>
                )}
              </div>
            </>
          )}
        </section>

        {/* copilot panel */}
        {analysis && (
          <aside className="w-[360px] shrink-0 border-l border-edge bg-panel/60">
            <Copilot
              analysis={analysis}
              onHighlight={(paths) => setHighlight(new Set(paths))}
              onSelect={(p) => setSelected(p)}
            />
          </aside>
        )}
      </div>
    </main>
  );
}

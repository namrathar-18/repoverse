"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { RepoAnalysis } from "@/lib/types";
import Copilot from "@/components/Copilot";
import Inspector from "@/components/Inspector";
import ProgressOverlay from "@/components/ProgressOverlay";

const CityCanvas = dynamic(() => import("@/components/CityCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-faint">
      Loading city…
    </div>
  ),
});

const SHOWCASE = [
  { label: "expressjs/express", url: "https://github.com/expressjs/express" },
  { label: "sindresorhus/got", url: "https://github.com/sindresorhus/got" },
  { label: "pallets/flask", url: "https://github.com/pallets/flask" },
];

export default function Explorer({
  initialAnalysis = null,
  showInput = true,
}: {
  initialAnalysis?: RepoAnalysis | null;
  showInput?: boolean;
}) {
  const [url, setUrl] = useState("");
  const [analysis, setAnalysis] = useState<RepoAnalysis | null>(initialAnalysis);
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<Set<string>>(new Set());
  const [showIssues, setShowIssues] = useState(false);
  const router = useRouter();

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
      setAnalysis(data.analysis as RepoAnalysis);
      // Invalidate cached dashboard/projects so new analysis shows immediately.
      router.refresh();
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
    <div className="flex h-full flex-col">
      {showInput && (
        <div className="flex items-center gap-2 border-b border-edge/60 px-4 py-2.5">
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
              className="w-full max-w-lg rounded-lg border border-edge bg-surface-2 px-3 py-1.5 text-sm outline-none focus:border-accent"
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
            <div className="hidden items-center gap-3 text-xs text-muted md:flex">
              <span>{analysis.repo.fileCount} files</span>
              <span>{analysis.stats.totalLoc.toLocaleString()} LOC</span>
              <span>{analysis.edges.length} deps</span>
              {analysis.stats.healthScore != null && (
                <span
                  className={`rounded-full px-2 py-0.5 font-semibold ${
                    analysis.stats.healthScore >= 70
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : analysis.stats.healthScore >= 40
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      : "bg-red-500/15 text-red-600 dark:text-red-300"
                  }`}
                >
                  Health {analysis.stats.healthScore}
                </span>
              )}
              {(analysis.issues ?? []).length > 0 && (
                <button
                  onClick={() => setShowIssues((s) => !s)}
                  className={`rounded-full border px-2 py-0.5 transition ${
                    showIssues
                      ? "border-accent text-accent"
                      : "border-edge text-muted hover:text-body"
                  }`}
                >
                  Issues ({analysis.issues.length})
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        <section className="relative flex-1">
          {loading && <ProgressOverlay repo={pending} />}

          {!analysis && !loading && (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <h1 className="max-w-2xl text-2xl font-bold tracking-tight md:text-3xl">
                Turn a repository into a 3D city
              </h1>
              <p className="mt-3 max-w-xl text-sm text-muted">
                Paste any public GitHub repo. Buildings are files — height is
                complexity, heat is churn, red is risk. Then ask the copilot.
              </p>
              {error && (
                <p className="mt-4 rounded-lg border border-risk/40 bg-risk/10 px-4 py-2 text-sm text-red-600 dark:text-red-300">
                  {error}
                </p>
              )}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                <span className="text-xs text-faint">Try:</span>
                {SHOWCASE.map((s) => (
                  <button
                    key={s.url}
                    onClick={() => {
                      setUrl(s.url);
                      analyze(s.url);
                    }}
                    className="rounded-full border border-edge bg-surface-2 px-3 py-1 text-xs text-body hover:border-accent/50 hover:text-body"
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
              {showIssues && (analysis.issues ?? []).length > 0 && (
                <div className="glass absolute right-4 top-4 z-20 flex max-h-[70%] w-96 flex-col rounded-xl shadow-2xl">
                  <div className="flex items-center justify-between border-b border-edge px-4 py-2.5">
                    <h3 className="text-sm font-semibold">
                      Detected issues ({analysis.issues.length})
                    </h3>
                    <button
                      onClick={() => setShowIssues(false)}
                      className="rounded px-2 py-0.5 text-muted hover:bg-white/10"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto p-2">
                    {analysis.issues.map((issue, i) => (
                      <button
                        key={i}
                        onClick={() => setSelected(issue.path)}
                        className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-surface-2"
                      >
                        <span
                          className={`mt-0.5 text-[10px] ${
                            issue.severity === "high"
                              ? "text-red-600 dark:text-red-400"
                              : issue.severity === "medium"
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-faint"
                          }`}
                        >
                          ●
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-mono text-[11px] text-muted">
                            {issue.path}
                            {issue.line ? `:${issue.line}` : ""}
                          </span>
                          <span className="block text-xs text-body">
                            {issue.message}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="glass absolute bottom-4 left-4 z-10 rounded-lg px-3 py-2 text-[11px] text-muted">
                <div className="flex items-center gap-4">
                  <span>▮ height = complexity</span>
                  <span className="text-amber-600 dark:text-amber-400">▮ heat = churn</span>
                  <span className="text-red-600 dark:text-red-400">▮ red = risk</span>
                </div>
                {topLanguages.length > 0 && (
                  <div className="mt-1 text-faint">
                    {topLanguages.map(([l, n]) => `${l} ${n}`).join(" · ")}
                    {analysis.repo.truncated && " · (sampled)"}
                  </div>
                )}
              </div>
            </>
          )}
        </section>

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
    </div>
  );
}

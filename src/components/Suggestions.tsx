"use client";

import { useState } from "react";
import type { RepoAnalysis } from "@/lib/types";
import type { AdvisorResult } from "@/lib/agent/advisor";

const SEV_STYLE: Record<string, string> = {
  high: "text-red-600 dark:text-red-400 border-red-500/40 bg-red-500/10",
  medium: "text-amber-600 dark:text-amber-400 border-amber-500/40 bg-amber-500/10",
  low: "text-sky-600 dark:text-sky-400 border-sky-500/40 bg-sky-500/10",
};

export default function Suggestions({ analysis }: { analysis: RepoAnalysis }) {
  const [result, setResult] = useState<AdvisorResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoName: `${analysis.repo.owner}/${analysis.repo.name}`,
          summary: analysis.summary,
          healthScore: analysis.stats.healthScore,
          issues: (analysis.issues ?? []).slice(0, 25),
          riskiest: [...analysis.files]
            .sort((a, b) => b.risk - a.risk)
            .slice(0, 8)
            .map((f) => ({ path: f.path, risk: f.risk, reasons: f.riskReasons })),
          knownPaths: analysis.files.map((f) => f.path),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed.");
      setResult(data as AdvisorResult);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to generate suggestions.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-hair bg-surface/60 p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 font-semibold">
            <span>✨</span> AI Risk-Reduction Plan
          </h2>
          <p className="text-sm text-muted">
            A prioritized, grounded plan to raise this repo&apos;s health score.
          </p>
        </div>
        <button
          onClick={generate}
          disabled={loading}
          className="shrink-0 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
        >
          {loading ? "Analyzing…" : result ? "Regenerate" : "Generate plan"}
        </button>
      </div>

      {error && (
        <p className="mt-3 rounded-lg border border-risk/40 bg-risk/10 px-3 py-2 text-sm text-red-600 dark:text-red-300">
          {error}
        </p>
      )}

      {loading && !result && (
        <div className="mt-4 space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-16 w-full" />
          ))}
        </div>
      )}

      {result && (
        <div className="mt-4 animate-rise">
          <div className="flex flex-wrap items-center gap-3 rounded-lg bg-surface-2 px-4 py-3">
            <span className="text-sm text-body">{result.overview}</span>
          </div>
          <div className="mt-3 flex items-center gap-2 text-sm">
            <span className="text-muted">Projected health gain:</span>
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
              +{result.projectedHealthGain} pts
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {result.suggestions.map((s, i) => (
              <div key={i} className="rounded-lg border border-hair bg-surface-2 p-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-medium text-body">{s.title}</h3>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      SEV_STYLE[s.severity] ?? SEV_STYLE.low
                    }`}
                  >
                    {s.severity} · {s.category}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted">{s.impact}</p>
                {s.steps.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {s.steps.map((step, n) => (
                      <li key={n} className="flex gap-2 text-sm text-body">
                        <span className="text-accent">{n + 1}.</span> {step}
                      </li>
                    ))}
                  </ul>
                )}
                {s.files.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {s.files.map((f) => (
                      <span
                        key={f}
                        className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 font-mono text-[10px] text-accent"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

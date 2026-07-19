"use client";

import { useState } from "react";
import type { RepoAnalysis } from "@/lib/types";
import Explorer from "@/components/Explorer";
import Suggestions from "@/components/Suggestions";

function HealthRing({ score }: { score: number }) {
  const color =
    score >= 70 ? "#34d399" : score >= 40 ? "#fbbf24" : "#f87171";
  const dash = (score / 100) * 100;
  return (
    <div className="relative h-24 w-24 shrink-0">
      <svg viewBox="0 0 36 36" className="h-24 w-24 -rotate-90">
        <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgb(var(--hair))" strokeWidth="3" />
        <circle
          cx="18"
          cy="18"
          r="15.9"
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeDasharray={`${dash} 100`}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold">{score}</span>
        <span className="text-[10px] text-faint">health</span>
      </div>
    </div>
  );
}

export default function ProjectView({ analysis }: { analysis: RepoAnalysis }) {
  const [tab, setTab] = useState<"city" | "report">("city");
  const counts = analysis.stats.issueCounts ?? { high: 0, medium: 0, low: 0 };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-1 border-b border-hair px-4">
        {(
          [
            { id: "city", label: "3D City" },
            { id: "report", label: "AI Report" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition ${
              tab === t.id
                ? "border-accent text-accent"
                : "border-transparent text-muted hover:text-body"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        {tab === "city" ? (
          <div className="h-full">
            <Explorer initialAnalysis={analysis} showInput={false} />
          </div>
        ) : (
          <div className="mx-auto max-w-4xl space-y-6 px-6 py-8">
            {/* health header */}
            <div className="flex flex-col items-center gap-6 rounded-xl border border-hair bg-surface/60 p-6 sm:flex-row">
              <HealthRing score={analysis.stats.healthScore ?? 0} />
              <div className="flex-1">
                <h2 className="text-lg font-semibold">
                  {analysis.repo.owner}/{analysis.repo.name}
                </h2>
                <p className="mt-1 text-sm text-muted">{analysis.summary}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full border border-red-500/40 bg-red-500/10 px-2 py-0.5 text-red-600 dark:text-red-400">
                    {counts.high} high
                  </span>
                  <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-amber-600 dark:text-amber-400">
                    {counts.medium} medium
                  </span>
                  <span className="rounded-full border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 text-sky-600 dark:text-sky-400">
                    {counts.low} low
                  </span>
                  <span className="rounded-full bg-surface-2 px-2 py-0.5 text-muted">
                    {analysis.repo.fileCount} files · {analysis.edges.length} deps
                  </span>
                </div>
                {(analysis.technologies ?? []).length > 0 && (
                  <div className="mt-3">
                    <div className="text-[10px] uppercase tracking-wider text-faint">
                      Technologies detected
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {analysis.technologies.map((t) => (
                        <span
                          key={t}
                          className="rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-xs text-accent"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* AI suggestions */}
            <Suggestions analysis={analysis} />

            {/* issue list */}
            {(analysis.issues ?? []).length > 0 && (
              <div className="rounded-xl border border-hair bg-surface/60 p-5">
                <h2 className="font-semibold">
                  Detected issues ({analysis.issues.length})
                </h2>
                <div className="mt-3 divide-y divide-hair">
                  {analysis.issues.slice(0, 40).map((issue, i) => (
                    <div key={i} className="flex items-start gap-3 py-2">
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
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] text-muted">
                          {issue.path}
                          {issue.line ? `:${issue.line}` : ""}
                        </div>
                        <div className="text-sm text-body">{issue.message}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

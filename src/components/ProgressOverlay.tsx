"use client";

import { useEffect, useState } from "react";

const STAGES = [
  "Fetching repository archive…",
  "Parsing source files…",
  "Computing complexity & metrics…",
  "Mining commit history for churn…",
  "Scoring risk & laying out the city…",
];

export default function ProgressOverlay({ repo }: { repo: string }) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const id = setInterval(
      () => setStage((s) => Math.min(s + 1, STAGES.length - 1)),
      1400
    );
    return () => clearInterval(id);
  }, []);

  const pct = ((stage + 1) / STAGES.length) * 100;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-ink/80 backdrop-blur">
      <div className="glass w-96 rounded-2xl p-6 text-center">
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-edge border-t-accent" />
        <p className="font-mono text-sm text-accent">{repo}</p>
        <p className="mt-2 text-sm text-slate-200">{STAGES[stage]}</p>
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-black/40">
          <div
            className="h-full rounded-full bg-accent transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-3 text-[11px] text-slate-500">
          Large repositories may take up to a minute.
        </p>
      </div>
    </div>
  );
}

"use client";

import type { RepoAnalysis } from "@/lib/types";

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex flex-col rounded-md bg-black/30 px-3 py-2">
      <span className="text-[10px] uppercase tracking-wider text-slate-500">
        {label}
      </span>
      <span className="text-sm font-semibold text-slate-100">{value}</span>
    </div>
  );
}

export default function Inspector({
  path,
  analysis,
  onClose,
}: {
  path: string;
  analysis: RepoAnalysis;
  onClose: () => void;
}) {
  const file = analysis.files.find((f) => f.path === path);
  if (!file) return null;

  const imports = analysis.edges
    .filter((e) => e.from === path)
    .map((e) => e.to);
  const dependents = analysis.edges
    .filter((e) => e.to === path)
    .map((e) => e.from);

  return (
    <div className="glass absolute left-4 top-4 z-20 w-80 rounded-xl p-4 shadow-2xl">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-accent">
            {file.language}
          </p>
          <h3 className="break-all font-mono text-sm text-slate-100">
            {file.path}
          </h3>
        </div>
        <button
          onClick={onClose}
          className="rounded px-2 py-1 text-slate-400 hover:bg-white/10"
        >
          ✕
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Metric label="Lines" value={file.loc} />
        <Metric label="Complexity" value={file.complexity} />
        <Metric label="Churn" value={`${file.churn} commits`} />
        <Metric label="Authors" value={file.authorCount} />
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-wider text-slate-500">
            Risk
          </span>
          <span className="text-xs font-semibold text-slate-200">
            {(file.risk * 100).toFixed(0)}%
          </span>
        </div>
        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-black/40">
          <div
            className="h-full rounded-full"
            style={{
              width: `${file.risk * 100}%`,
              background: "linear-gradient(90deg,#22d3ee,#f59e0b,#ef4444)",
            }}
          />
        </div>
        <p className="mt-1 text-xs text-slate-400">
          {file.riskReasons.join(" · ")}
        </p>
      </div>

      {(analysis.issues ?? []).some((i) => i.path === path) && (
        <div className="mt-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-500">
            Issues in this file
          </p>
          <ul className="mt-1 space-y-1">
            {(analysis.issues ?? [])
              .filter((i) => i.path === path)
              .slice(0, 5)
              .map((i, n) => (
                <li key={n} className="flex items-start gap-1.5 text-xs">
                  <span
                    className={
                      i.severity === "high"
                        ? "text-red-400"
                        : i.severity === "medium"
                        ? "text-amber-400"
                        : "text-slate-500"
                    }
                  >
                    ●
                  </span>
                  <span className="text-slate-300">{i.message}</span>
                </li>
              ))}
          </ul>
        </div>
      )}

      {(imports.length > 0 || dependents.length > 0) && (
        <div className="mt-3 space-y-2 text-xs">
          {imports.length > 0 && (
            <div>
              <p className="text-slate-500">Imports ({imports.length})</p>
              <p className="break-all font-mono text-slate-300">
                {imports.slice(0, 6).join(", ")}
                {imports.length > 6 ? " …" : ""}
              </p>
            </div>
          )}
          {dependents.length > 0 && (
            <div>
              <p className="text-slate-500">Used by ({dependents.length})</p>
              <p className="break-all font-mono text-slate-300">
                {dependents.slice(0, 6).join(", ")}
                {dependents.length > 6 ? " …" : ""}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

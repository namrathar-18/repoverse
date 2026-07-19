"use client";

import { useState } from "react";
import type { RepoAnalysis } from "@/lib/types";

function download(filename: string, mime: string, content: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function toCsv(analysis: RepoAnalysis): string {
  const header =
    "path,language,loc,complexity,functions,churn,authors,risk";
  const rows = analysis.files.map((f) =>
    [
      `"${f.path}"`,
      f.language,
      f.loc,
      f.complexity,
      f.functionCount,
      f.churn,
      f.authorCount,
      f.risk.toFixed(3),
    ].join(",")
  );
  return [header, ...rows].join("\n");
}

function toMarkdown(analysis: RepoAnalysis): string {
  const { repo, stats, issues } = analysis;
  const topRisk = [...analysis.files]
    .sort((a, b) => b.risk - a.risk)
    .slice(0, 10);
  const lines = [
    `# ${repo.owner}/${repo.name} — Analysis Report`,
    ``,
    `Generated ${new Date(stats.analyzedAt).toLocaleString()} · [Repository](${repo.url})`,
    ``,
    `## Summary`,
    ``,
    analysis.summary,
    ``,
    `| Metric | Value |`,
    `|---|---|`,
    `| Health score | ${stats.healthScore}/100 |`,
    `| Files analyzed | ${repo.fileCount} |`,
    `| Lines of code | ${stats.totalLoc.toLocaleString()} |`,
    `| Dependency edges | ${analysis.edges.length} |`,
    `| Issues (high/med/low) | ${stats.issueCounts.high}/${stats.issueCounts.medium}/${stats.issueCounts.low} |`,
    ``,
    `## Top risk files`,
    ``,
    `| File | Risk | Why |`,
    `|---|---|---|`,
    ...topRisk.map(
      (f) =>
        `| \`${f.path}\` | ${(f.risk * 100).toFixed(0)}% | ${f.riskReasons.join("; ")} |`
    ),
    ``,
    `## Detected issues (${issues.length})`,
    ``,
    ...(issues.length
      ? issues
          .slice(0, 50)
          .map(
            (i) =>
              `- **[${i.severity}]** \`${i.path}${i.line ? `:${i.line}` : ""}\` — ${i.message}`
          )
      : ["No issues detected."]),
    ``,
  ];
  return lines.join("\n");
}

export default function ExportMenu({ analysis }: { analysis: RepoAnalysis }) {
  const [open, setOpen] = useState(false);
  const base = `${analysis.repo.owner}-${analysis.repo.name}`;

  const items = [
    {
      label: "Markdown report",
      run: () => download(`${base}-report.md`, "text/markdown", toMarkdown(analysis)),
    },
    {
      label: "CSV (file metrics)",
      run: () => download(`${base}-metrics.csv`, "text/csv", toCsv(analysis)),
    },
    {
      label: "JSON (full analysis)",
      run: () =>
        download(`${base}-analysis.json`, "application/json", JSON.stringify(analysis, null, 2)),
    },
  ];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="rounded-lg border border-edge px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/5"
      >
        Export ▾
      </button>
      {open && (
        <div className="absolute right-0 top-9 z-40 w-48 rounded-lg border border-edge bg-panel p-1 shadow-xl">
          {items.map((item) => (
            <button
              key={item.label}
              onClick={() => {
                item.run();
                setOpen(false);
              }}
              className="block w-full rounded px-3 py-2 text-left text-xs text-slate-200 hover:bg-white/5"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

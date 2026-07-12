// Rule-based, transparent risk score in [0,1]. NOT a trained model — a
// weighted blend of churn, complexity, author count and coupling degree, each
// min-max normalised across the repo. The roadmap (PRD/SRS) replaces this with
// a gradient-boosting model trained on git-history features.

import type { DependencyEdge, FileNode } from "@/lib/types";

const WEIGHTS = {
  churn: 0.35,
  complexity: 0.3,
  authors: 0.15,
  coupling: 0.2,
};

function normaliser(values: number[]): (v: number) => number {
  const max = Math.max(...values, 0);
  const min = Math.min(...values, 0);
  const span = max - min;
  return (v: number) => (span === 0 ? 0 : (v - min) / span);
}

export function scoreRisk(
  files: FileNode[],
  edges: DependencyEdge[]
): void {
  const coupling = new Map<string, number>();
  for (const e of edges) {
    coupling.set(e.from, (coupling.get(e.from) ?? 0) + 1);
    coupling.set(e.to, (coupling.get(e.to) ?? 0) + 1);
  }

  const nChurn = normaliser(files.map((f) => f.churn));
  const nCx = normaliser(files.map((f) => f.complexity));
  const nAuth = normaliser(files.map((f) => f.authorCount));
  const nCoup = normaliser(files.map((f) => coupling.get(f.path) ?? 0));

  for (const f of files) {
    const c = coupling.get(f.path) ?? 0;
    const parts = {
      churn: nChurn(f.churn) * WEIGHTS.churn,
      complexity: nCx(f.complexity) * WEIGHTS.complexity,
      authors: nAuth(f.authorCount) * WEIGHTS.authors,
      coupling: nCoup(c) * WEIGHTS.coupling,
    };
    f.risk = Math.min(
      1,
      parts.churn + parts.complexity + parts.authors + parts.coupling
    );

    const reasons: string[] = [];
    if (nChurn(f.churn) > 0.6) reasons.push(`changes often (${f.churn} commits)`);
    if (nCx(f.complexity) > 0.6)
      reasons.push(`high complexity (~${f.complexity})`);
    if (nCoup(c) > 0.6) reasons.push(`highly coupled (${c} dependencies)`);
    if (nAuth(f.authorCount) > 0.6)
      reasons.push(`many authors (${f.authorCount})`);
    if (reasons.length === 0) reasons.push("baseline risk");
    f.riskReasons = reasons;
  }
}

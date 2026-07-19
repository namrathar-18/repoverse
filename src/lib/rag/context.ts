// Client-side assembly of the compact CopilotContext sent to /api/chat.
// Retrieval + fact selection happen in the browser so we never re-upload the
// whole repo per chat turn.

import type { RepoAnalysis } from "@/lib/types";
import type { CopilotContext } from "@/lib/agent/copilot";
import { buildIndex, retrieve } from "./retrieve";

export function makeContextBuilder(analysis: RepoAnalysis) {
  const index = buildIndex(analysis.chunks);

  const riskiest = [...analysis.files]
    .sort((a, b) => b.risk - a.risk)
    .slice(0, 6)
    .map((f) => ({ path: f.path, risk: f.risk, reasons: f.riskReasons }));

  const importsOf = new Map<string, string[]>();
  const dependentsOf = new Map<string, string[]>();
  for (const e of analysis.edges) {
    if (!importsOf.has(e.from)) importsOf.set(e.from, []);
    importsOf.get(e.from)!.push(e.to);
    if (!dependentsOf.has(e.to)) dependentsOf.set(e.to, []);
    dependentsOf.get(e.to)!.push(e.from);
  }

  const knownPaths = analysis.files.map((f) => f.path);

  const topIssues = (analysis.issues ?? []).slice(0, 15).map((i) => ({
    kind: i.kind,
    severity: i.severity,
    path: i.path,
    message: i.message,
  }));

  return function build(question: string): CopilotContext {
    const retrieved = retrieve(question, index, 8).map((c) => ({
      path: c.path,
      symbol: c.symbol,
      content: c.content,
    }));

    const focusPaths = new Set<string>([
      ...retrieved.map((r) => r.path),
      ...riskiest.map((r) => r.path),
    ]);

    const dependencies = [...focusPaths].slice(0, 12).map((path) => ({
      path,
      imports: (importsOf.get(path) ?? []).slice(0, 12),
      dependents: (dependentsOf.get(path) ?? []).slice(0, 12),
    }));

    return {
      repoName: `${analysis.repo.owner}/${analysis.repo.name}`,
      summary: analysis.summary,
      retrieved,
      riskiest,
      dependencies,
      issues: topIssues,
      knownPaths,
    };
  };
}

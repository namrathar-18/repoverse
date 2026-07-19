// Orchestrates the full analysis pipeline for one repository and produces the
// RepoAnalysis consumed by the 3D city and the copilot.

import type {
  CodeChunk,
  DependencyEdge,
  FileNode,
  Issue,
  RepoAnalysis,
} from "@/lib/types";
import { computeHealthScore, detectIssues } from "./detectors";
import { languageOf } from "./language";
import { computeMetrics } from "./metrics";
import { extractEdges } from "./deps";
import { scoreRisk } from "./risk";
import { buildLayout } from "./layout";
import { chunkFile } from "./chunk";
import {
  fetchChurn,
  fetchRepoFiles,
  getRepoMeta,
  parseRepoUrl,
  type RawFile,
} from "./github";
import { detectTechnologies } from "./technologies";

function dirOf(path: string): string {
  const parts = path.split("/");
  return parts.slice(0, -1).join("/");
}

function nameOf(path: string): string {
  return path.split("/").pop() ?? path;
}

export async function analyzeRepo(url: string): Promise<RepoAnalysis> {
  const { owner, name } = parseRepoUrl(url);
  const meta = await getRepoMeta(owner, name);

  const [{ files: raw, truncated, languageCounts, manifests }, churnData] =
    await Promise.all([
      fetchRepoFiles(meta),
      fetchChurn(meta).catch(() => ({
        churn: new Map<string, number>(),
        authors: new Map<string, Set<string>>(),
      })),
    ]);

  const files: FileNode[] = raw.map((f: RawFile) => {
    const m = computeMetrics(f.content);
    const authorSet = churnData.authors.get(f.path);
    return {
      path: f.path,
      dir: dirOf(f.path),
      name: nameOf(f.path),
      language: languageOf(f.path),
      loc: m.loc,
      complexity: m.complexity,
      functionCount: m.functionCount,
      churn: churnData.churn.get(f.path) ?? 0,
      authorCount: authorSet ? authorSet.size : 0,
      risk: 0,
      riskReasons: [],
    };
  });

  const edges: DependencyEdge[] = extractEdges(
    raw.map((f) => ({ path: f.path, content: f.content }))
  );
  scoreRisk(files, edges);

  const layout = buildLayout(files);

  const chunks: CodeChunk[] = [];
  for (const f of raw) {
    for (const c of chunkFile(f.path, f.content)) chunks.push(c);
  }

  // Full language distribution across the whole repo (all file types), with a
  // fallback to code-file languages if the tally came back empty.
  const languages: Record<string, number> =
    Object.keys(languageCounts).length > 0 ? { ...languageCounts } : {};
  let totalLoc = 0;
  for (const f of files) {
    if (Object.keys(languageCounts).length === 0) {
      languages[f.language] = (languages[f.language] ?? 0) + 1;
    }
    totalLoc += f.loc;
  }

  const languagesPresent = new Set(Object.keys(languages));
  const technologies = detectTechnologies(manifests, languagesPresent);

  const issues: Issue[] = detectIssues(raw, chunks, edges);
  const issueCounts = {
    high: issues.filter((i) => i.severity === "high").length,
    medium: issues.filter((i) => i.severity === "medium").length,
    low: issues.filter((i) => i.severity === "low").length,
  };
  const avgRisk =
    files.reduce((s, f) => s + f.risk, 0) / Math.max(files.length, 1);
  const healthScore = computeHealthScore(avgRisk, issueCounts);

  const summary = buildSummary(owner, name, files, languages, edges);

  return {
    repo: {
      owner,
      name,
      url: `https://github.com/${owner}/${name}`,
      defaultBranch: meta.defaultBranch,
      fileCount: files.length,
      truncated,
    },
    summary,
    files,
    edges,
    layout,
    chunks,
    issues,
    technologies,
    stats: {
      totalLoc,
      languages,
      analyzedAt: new Date().toISOString(),
      healthScore,
      issueCounts,
    },
  };
}

function buildSummary(
  owner: string,
  name: string,
  files: FileNode[],
  languages: Record<string, number>,
  edges: DependencyEdge[]
): string {
  const langList = Object.entries(languages)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([l, n]) => `${l} (${n})`)
    .join(", ");
  const topRisk = [...files]
    .sort((a, b) => b.risk - a.risk)
    .slice(0, 3)
    .map((f) => f.path)
    .join(", ");
  return (
    `${owner}/${name} — ${files.length} source files. ` +
    `Primary languages: ${langList}. ` +
    `${edges.length} internal dependency links detected. ` +
    `Highest-risk files: ${topRisk}.`
  );
}

// Static issue detection: secrets, insecure patterns, code smells, duplicate
// blocks, and circular dependencies. Heuristic by design (runs serverless with
// no native tooling); each detector favours precision over recall so the issue
// list stays credible.

import type { CodeChunk, DependencyEdge, Issue } from "@/lib/types";
import type { RawFile } from "./github";

const MAX_ISSUES = 250;

// ── secrets & credentials ──────────────────────────────────────────────────
const SECRET_PATTERNS: Array<{ re: RegExp; label: string }> = [
  { re: /AKIA[0-9A-Z]{16}/, label: "AWS access key ID" },
  { re: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/, label: "Private key material" },
  { re: /ghp_[A-Za-z0-9]{36}/, label: "GitHub personal access token" },
  { re: /gsk_[A-Za-z0-9]{20,}/, label: "Groq API key" },
  { re: /sk-[A-Za-z0-9]{20,}/, label: "Secret API key (sk-…)" },
  { re: /xox[baprs]-[A-Za-z0-9-]{10,}/, label: "Slack token" },
  {
    re: /(password|passwd|secret|api[_-]?key|auth[_-]?token)\s*[:=]\s*['"][^'"\s]{8,}['"]/i,
    label: "Hardcoded credential",
  },
];

// ── insecure code patterns ─────────────────────────────────────────────────
const INSECURE_PATTERNS: Array<{ re: RegExp; label: string; severity: Issue["severity"] }> = [
  { re: /\beval\s*\(/, label: "eval() usage — code injection risk", severity: "high" },
  { re: /new\s+Function\s*\(/, label: "new Function() — dynamic code execution", severity: "medium" },
  { re: /dangerouslySetInnerHTML/, label: "dangerouslySetInnerHTML — XSS risk if unsanitised", severity: "medium" },
  { re: /child_process/, label: "child_process usage — review for command injection", severity: "low" },
  {
    re: /(SELECT|INSERT|UPDATE|DELETE)[^"'`\n]{0,60}["'`]\s*\+/i,
    label: "SQL built by string concatenation — injection risk",
    severity: "high",
  },
];

function isEnvExample(path: string): boolean {
  return /\.env\.example$|\.env\.sample$|README|\.md$/i.test(path);
}

export function detectIssues(
  raw: RawFile[],
  chunks: CodeChunk[],
  edges: DependencyEdge[]
): Issue[] {
  const issues: Issue[] = [];
  const push = (i: Issue) => {
    if (issues.length < MAX_ISSUES) issues.push(i);
  };

  for (const f of raw) {
    const lines = f.content.split("\n");

    // Secrets (skip docs/templates where placeholders live).
    if (!isEnvExample(f.path)) {
      for (const { re, label } of SECRET_PATTERNS) {
        const idx = lines.findIndex((l) => re.test(l));
        if (idx >= 0) {
          push({
            kind: "secret",
            severity: "high",
            path: f.path,
            line: idx + 1,
            message: `${label} appears to be committed in source`,
          });
        }
      }
    }

    // Insecure patterns.
    for (const { re, label, severity } of INSECURE_PATTERNS) {
      const idx = lines.findIndex((l) => re.test(l));
      if (idx >= 0) {
        push({ kind: "insecure-pattern", severity, path: f.path, line: idx + 1, message: label });
      }
    }

    // Huge file.
    const loc = lines.length;
    if (loc > 800) {
      push({
        kind: "huge-file",
        severity: loc > 1500 ? "high" : "medium",
        path: f.path,
        message: `File is ${loc} lines — consider splitting into modules`,
      });
    }

    // Deep nesting (indentation heuristic).
    let maxDepth = 0;
    let maxLine = 0;
    lines.forEach((l, i) => {
      const m = l.match(/^[\t ]*/)?.[0] ?? "";
      const depth = m.replace(/\t/g, "    ").length / 4;
      if (depth > maxDepth) {
        maxDepth = depth;
        maxLine = i + 1;
      }
    });
    if (maxDepth >= 7) {
      push({
        kind: "deep-nesting",
        severity: "medium",
        path: f.path,
        line: maxLine,
        message: `Nesting reaches depth ${Math.floor(maxDepth)} — extract helper functions`,
      });
    }

    // Long parameter lists.
    const paramMatch = f.content.match(/\(([^()]{40,})\)\s*(=>|\{)/);
    if (paramMatch && paramMatch[1].split(",").length >= 6) {
      push({
        kind: "long-parameter-list",
        severity: "low",
        path: f.path,
        message: `A function takes ${paramMatch[1].split(",").length}+ parameters — group into an options object`,
      });
    }
  }

  // Long functions (from chunk spans).
  for (const c of chunks) {
    const span = c.endLine - c.startLine + 1;
    if (span > 120) {
      push({
        kind: "long-function",
        severity: span > 250 ? "high" : "medium",
        path: c.path,
        line: c.startLine,
        message: `${c.symbol} spans ~${span} lines — decompose it`,
      });
    }
  }

  // Duplicate code blocks (normalised 6-line windows across files).
  const WINDOW = 6;
  const seen = new Map<string, { path: string; line: number }>();
  const reportedPairs = new Set<string>();
  let dupCount = 0;
  for (const f of raw) {
    if (dupCount >= 20) break;
    const norm = f.content
      .split("\n")
      .map((l) => l.trim().replace(/\s+/g, " "));
    for (let i = 0; i + WINDOW <= norm.length && dupCount < 20; i++) {
      const block = norm.slice(i, i + WINDOW).join("¶");
      if (block.length < 120 || /^[¶{}();,\s]*$/.test(block)) continue;
      const prev = seen.get(block);
      if (prev && prev.path !== f.path) {
        const pairKey = [prev.path, f.path].sort().join("↔");
        if (!reportedPairs.has(pairKey)) {
          reportedPairs.add(pairKey);
          dupCount++;
          push({
            kind: "duplicate-code",
            severity: "low",
            path: f.path,
            line: i + 1,
            message: `Duplicated block also found in ${prev.path}:${prev.line}`,
          });
        }
      } else if (!prev) {
        seen.set(block, { path: f.path, line: i + 1 });
      }
    }
  }

  // Circular dependencies (Tarjan SCC over the import graph).
  for (const cycle of findCycles(edges).slice(0, 10)) {
    push({
      kind: "circular-dependency",
      severity: "high",
      path: cycle[0],
      message: `Circular dependency: ${cycle.join(" → ")} → ${cycle[0]}`,
    });
  }

  const rank = { high: 0, medium: 1, low: 2 } as const;
  return issues.sort((a, b) => rank[a.severity] - rank[b.severity]);
}

// Tarjan strongly-connected components; returns components with >1 node.
function findCycles(edges: DependencyEdge[]): string[][] {
  const adj = new Map<string, string[]>();
  const nodes = new Set<string>();
  for (const e of edges) {
    nodes.add(e.from);
    nodes.add(e.to);
    if (!adj.has(e.from)) adj.set(e.from, []);
    adj.get(e.from)!.push(e.to);
  }

  let index = 0;
  const idx = new Map<string, number>();
  const low = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const out: string[][] = [];

  const strongconnect = (v: string) => {
    idx.set(v, index);
    low.set(v, index);
    index++;
    stack.push(v);
    onStack.add(v);

    for (const w of adj.get(v) ?? []) {
      if (!idx.has(w)) {
        strongconnect(w);
        low.set(v, Math.min(low.get(v)!, low.get(w)!));
      } else if (onStack.has(w)) {
        low.set(v, Math.min(low.get(v)!, idx.get(w)!));
      }
    }

    if (low.get(v) === idx.get(v)) {
      const comp: string[] = [];
      let w: string;
      do {
        w = stack.pop()!;
        onStack.delete(w);
        comp.push(w);
      } while (w !== v);
      if (comp.length > 1) out.push(comp.reverse());
    }
  };

  for (const n of nodes) if (!idx.has(n)) strongconnect(n);
  return out;
}

// Health score 0–100 from risk + issue mix.
export function computeHealthScore(
  avgRisk: number,
  counts: { high: number; medium: number; low: number }
): number {
  let score = 100;
  score -= avgRisk * 30;
  score -= Math.min(counts.high * 5, 30);
  score -= Math.min(counts.medium * 1.5, 20);
  score -= Math.min(counts.low * 0.5, 10);
  return Math.max(5, Math.round(score));
}

// AI risk-reduction advisor: turns detected issues + risk data into a
// prioritized, grounded remediation plan. Same anti-hallucination contract as
// the copilot — every referenced path is validated against the real file set.

import { complete, activeProvider, type ChatMessage } from "@/lib/llm/client";

export interface AdvisorInput {
  repoName: string;
  summary: string;
  healthScore: number;
  issues: Array<{ kind: string; severity: string; path: string; message: string }>;
  riskiest: Array<{ path: string; risk: number; reasons: string[] }>;
  knownPaths: string[];
}

export interface Suggestion {
  title: string;
  severity: "high" | "medium" | "low";
  category: string;
  files: string[];
  impact: string;
  steps: string[];
}

export interface AdvisorResult {
  overview: string;
  projectedHealthGain: number;
  suggestions: Suggestion[];
}

const SYSTEM = `You are RepoVerse's AI Risk-Reduction Advisor, a principal engineer.
Given a repository's detected issues and risk data, produce a prioritized, actionable plan to reduce risk and technical debt.
Rules:
- Only reference file paths present in the provided context. Never invent paths.
- Order suggestions by impact (highest risk reduction first).
- Each suggestion must be concrete and independently actionable.
Respond ONLY with a JSON object of this exact shape:
{
  "overview": "one-paragraph summary of the codebase's risk posture",
  "projectedHealthGain": <integer 0-40, estimated health-score points recoverable>,
  "suggestions": [
    {
      "title": "short imperative title",
      "severity": "high" | "medium" | "low",
      "category": "security" | "complexity" | "duplication" | "architecture" | "testing" | "documentation",
      "files": ["exact/path"],
      "impact": "why this reduces risk",
      "steps": ["concrete step", "concrete step"]
    }
  ]
}`;

export function advisorConfigured(): boolean {
  return activeProvider() !== "none";
}

export async function generateSuggestions(
  input: AdvisorInput
): Promise<AdvisorResult> {
  const user = [
    `Repository: ${input.repoName}`,
    `Health score: ${input.healthScore}/100`,
    `Overview: ${input.summary}`,
    "",
    "Detected issues:",
    ...input.issues
      .slice(0, 25)
      .map((i) => `- [${i.severity}] ${i.kind} in ${i.path}: ${i.message}`),
    "",
    "Highest-risk files:",
    ...input.riskiest
      .slice(0, 8)
      .map((r) => `- ${r.path} (risk ${r.risk.toFixed(2)}): ${r.reasons.join("; ")}`),
    "",
    "Produce the remediation plan.",
  ].join("\n");

  const messages: ChatMessage[] = [
    { role: "system", content: SYSTEM },
    { role: "user", content: user },
  ];

  const raw = await complete(messages);
  const parsed = safeParse(raw);
  const known = new Set(input.knownPaths);

  const suggestions: Suggestion[] = (parsed.suggestions ?? [])
    .map((s) => ({
      title: s.title ?? "Untitled suggestion",
      severity: (["high", "medium", "low"].includes(s.severity as string)
        ? s.severity
        : "medium") as Suggestion["severity"],
      category: s.category ?? "architecture",
      files: (s.files ?? []).filter((p) => known.has(p)),
      impact: s.impact ?? "",
      steps: Array.isArray(s.steps) ? s.steps.slice(0, 6) : [],
    }))
    .slice(0, 12);

  return {
    overview: parsed.overview ?? "No overview available.",
    projectedHealthGain: Math.max(
      0,
      Math.min(40, Math.round(parsed.projectedHealthGain ?? 0))
    ),
    suggestions,
  };
}

function safeParse(raw: string): Partial<AdvisorResult> {
  try {
    return JSON.parse(raw);
  } catch {
    const m = raw.match(/\{[\s\S]*\}/);
    if (m) {
      try {
        return JSON.parse(m[0]);
      } catch {
        /* noop */
      }
    }
    return {};
  }
}

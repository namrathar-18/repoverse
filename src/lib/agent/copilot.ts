// The copilot: grounds the LLM in retrieved code + repo facts, forces a
// structured JSON answer, then validates every cited path against the real file
// set so the model cannot invent files (the core anti-hallucination guarantee).

import { complete, activeProvider, type ChatMessage } from "@/lib/llm/client";
import type { ChatResponse } from "@/lib/types";
import { personaFor } from "./personas";

export interface CopilotContext {
  repoName: string;
  summary: string;
  // Compact, retrieved-only context assembled on the client.
  retrieved: Array<{ path: string; symbol: string; content: string }>;
  riskiest: Array<{ path: string; risk: number; reasons: string[] }>;
  dependencies: Array<{ path: string; imports: string[]; dependents: string[] }>;
  issues?: Array<{ kind: string; severity: string; path: string; message: string }>;
  knownPaths: string[];
}

const SYSTEM = `You are RepoVerse Copilot, analysing a codebase.
{{PERSONA}}
You answer questions about the repository ONLY using the provided context (retrieved code, risk data, dependency data, detected issues).
Rules:
- Never invent file paths. Only reference paths that appear in the provided context.
- Cite the specific files your answer relies on.
- Be concise and concrete. Prefer naming real files and functions over generalities.
- If the context is insufficient, say so plainly instead of guessing.
Respond ONLY with a JSON object of this exact shape:
{
  "answer": "markdown answer with file paths in backticks",
  "citations": [{ "path": "exact/file/path", "reason": "why this file matters" }],
  "highlightPaths": ["exact/file/path", ...]
}`;

function buildUserPrompt(ctx: CopilotContext, question: string): string {
  const parts: string[] = [];
  parts.push(`Repository: ${ctx.repoName}`);
  parts.push(`Overview: ${ctx.summary}`);

  if (ctx.riskiest.length) {
    parts.push(
      "\nHighest-risk files:\n" +
        ctx.riskiest
          .map(
            (r) =>
              `- ${r.path} (risk ${r.risk.toFixed(2)}): ${r.reasons.join("; ")}`
          )
          .join("\n")
    );
  }
  if (ctx.dependencies.length) {
    parts.push(
      "\nDependency facts:\n" +
        ctx.dependencies
          .map(
            (d) =>
              `- ${d.path} imports [${d.imports.join(", ") || "none"}]; used by [${
                d.dependents.join(", ") || "none"
              }]`
          )
          .join("\n")
    );
  }
  if (ctx.issues && ctx.issues.length) {
    parts.push(
      "\nDetected issues (static analysis):\n" +
        ctx.issues
          .map((i) => `- [${i.severity}] ${i.kind} in ${i.path}: ${i.message}`)
          .join("\n")
    );
  }
  if (ctx.retrieved.length) {
    parts.push(
      "\nRetrieved code:\n" +
        ctx.retrieved
          .map(
            (r) =>
              `--- ${r.path} (${r.symbol}) ---\n${r.content.slice(0, 1600)}`
          )
          .join("\n\n")
    );
  }
  parts.push(`\nQuestion: ${question}`);
  return parts.join("\n");
}

export function copilotConfigured(): boolean {
  return activeProvider() !== "none";
}

export async function askCopilot(
  ctx: CopilotContext,
  question: string,
  agentId?: string
): Promise<ChatResponse> {
  const persona = personaFor(agentId);
  const messages: ChatMessage[] = [
    { role: "system", content: SYSTEM.replace("{{PERSONA}}", persona.brief) },
    { role: "user", content: buildUserPrompt(ctx, question) },
  ];

  const raw = await complete(messages);
  const parsed = safeParse(raw);
  const known = new Set(ctx.knownPaths);

  // Anti-hallucination: drop any path not in the real repo.
  const citations = (parsed.citations ?? [])
    .filter((c) => c && known.has(c.path))
    .slice(0, 8);
  const highlightPaths = [
    ...new Set(
      [...(parsed.highlightPaths ?? []), ...citations.map((c) => c.path)].filter(
        (p) => known.has(p)
      )
    ),
  ].slice(0, 20);

  return {
    answer:
      parsed.answer ||
      "I couldn't produce a grounded answer for that. Try rephrasing or asking about a specific file or area.",
    citations,
    highlightPaths,
  };
}

function safeParse(raw: string): Partial<ChatResponse> {
  try {
    return JSON.parse(raw);
  } catch {
    // Attempt to recover a JSON object embedded in prose.
    const m = raw.match(/\{[\s\S]*\}/);
    if (m) {
      try {
        return JSON.parse(m[0]);
      } catch {
        /* fall through */
      }
    }
    return { answer: raw.slice(0, 1200), citations: [], highlightPaths: [] };
  }
}

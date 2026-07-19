"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import type { ChatResponse, RepoAnalysis } from "@/lib/types";
import { makeContextBuilder } from "@/lib/rag/context";

interface Turn {
  role: "user" | "assistant";
  text: string;
  citations?: ChatResponse["citations"];
}

const AGENTS = [
  { id: "general", name: "Copilot", icon: "🤖" },
  { id: "architect", name: "Architect", icon: "🏛️" },
  { id: "security", name: "Security", icon: "🛡️" },
  { id: "performance", name: "Performance", icon: "⚡" },
  { id: "refactoring", name: "Refactor", icon: "🧹" },
  { id: "docs", name: "Docs", icon: "📚" },
];

const SUGGESTIONS: Record<string, string[]> = {
  general: [
    "Where's the riskiest code to touch before a release, and why?",
    "Give me a high-level tour of this codebase.",
    "Which files change most often and what do they do?",
  ],
  architect: [
    "Explain the architecture and main module boundaries.",
    "Where is coupling highest, and how would you restructure it?",
  ],
  security: [
    "Audit this repo for security issues and rank them by severity.",
    "Are there any committed secrets or injection risks?",
  ],
  performance: [
    "Where are the likely performance bottlenecks?",
    "Which files are complexity hotspots worth optimizing?",
  ],
  refactoring: [
    "Give me a prioritized refactoring plan for the worst code smells.",
    "Which duplicated or oversized code should be cleaned up first?",
  ],
  docs: [
    "Generate a README overview for this repository.",
    "Document the main modules and how they fit together.",
  ],
};

// Very small markdown-ish renderer for inline code + line breaks.
function renderText(text: string) {
  const html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br/>");
  return { __html: html };
}

export default function Copilot({
  analysis,
  onHighlight,
  onSelect,
}: {
  analysis: RepoAnalysis;
  onHighlight: (paths: string[]) => void;
  onSelect: (path: string) => void;
}) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [agent, setAgent] = useState("general");
  const buildContext = useMemo(() => makeContextBuilder(analysis), [analysis]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [turns, loading]);

  async function ask(question: string) {
    if (!question.trim() || loading) return;
    setError(null);
    setInput("");
    setTurns((t) => [...t, { role: "user", text: question }]);
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          context: buildContext(question),
          agent,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "The copilot failed.");
      const reply = data as ChatResponse;
      setTurns((t) => [
        ...t,
        { role: "assistant", text: reply.answer, citations: reply.citations },
      ]);
      onHighlight(reply.highlightPaths ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-edge px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-100">AI Agents</h2>
        <p className="text-xs text-slate-500">
          Grounded in {analysis.repo.name}&apos;s code · cites real files
        </p>
        <div className="mt-2 flex flex-wrap gap-1">
          {AGENTS.map((a) => (
            <button
              key={a.id}
              onClick={() => setAgent(a.id)}
              title={a.name}
              className={`rounded-full px-2 py-0.5 text-[11px] transition ${
                agent === a.id
                  ? "bg-accent text-black font-semibold"
                  : "border border-edge bg-black/20 text-slate-400 hover:text-slate-200"
              }`}
            >
              {a.icon} {a.name}
            </button>
          ))}
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {turns.length === 0 && (
          <div className="space-y-2">
            <p className="text-xs text-slate-500">Try asking:</p>
            {(SUGGESTIONS[agent] ?? SUGGESTIONS.general).map((s) => (
              <button
                key={s}
                onClick={() => ask(s)}
                className="block w-full rounded-lg border border-edge bg-black/20 px-3 py-2 text-left text-xs text-slate-300 transition hover:border-accent/50 hover:text-white"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {turns.map((turn, i) => (
          <div
            key={i}
            className={
              turn.role === "user"
                ? "ml-6 rounded-lg bg-accent/10 px-3 py-2 text-sm text-slate-100"
                : "mr-2 rounded-lg bg-black/30 px-3 py-2 text-sm text-slate-200"
            }
          >
            <div
              className="prose-chat"
              dangerouslySetInnerHTML={renderText(turn.text)}
            />
            {turn.citations && turn.citations.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {turn.citations.map((c) => (
                  <button
                    key={c.path}
                    title={c.reason}
                    onClick={() => onSelect(c.path)}
                    className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 font-mono text-[10px] text-accent hover:bg-accent/20"
                  >
                    {c.path.split("/").pop()}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="mr-2 rounded-lg bg-black/30 px-3 py-2 text-sm text-slate-400">
            <span className="inline-flex gap-1">
              Reading the code
              <span className="animate-pulse">…</span>
            </span>
          </div>
        )}
        {error && (
          <div className="rounded-lg border border-risk/40 bg-risk/10 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="border-t border-edge p-3"
      >
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about this codebase…"
            className="flex-1 rounded-lg border border-edge bg-black/40 px-3 py-2 text-sm text-slate-100 outline-none focus:border-accent"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-black disabled:opacity-50"
          >
            Ask
          </button>
        </div>
      </form>
    </div>
  );
}

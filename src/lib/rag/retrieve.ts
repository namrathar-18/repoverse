// Lightweight lexical retrieval over code chunks. Runs in the browser so the
// full repo never has to be re-sent to the server on every chat turn — only the
// top-k retrieved chunks are. TF-IDF-style scoring with code-identifier
// tokenisation. The roadmap replaces this with pgvector embedding search.

import type { CodeChunk } from "@/lib/types";

function tokenize(text: string): string[] {
  return (
    text
      .toLowerCase()
      // split camelCase / snake_case / paths into words
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length > 1)
  );
}

export interface RetrievedChunk extends CodeChunk {
  score: number;
}

export function buildIndex(chunks: CodeChunk[]) {
  const df = new Map<string, number>();
  const docs = chunks.map((c) => {
    const tokens = tokenize(`${c.path} ${c.symbol} ${c.content}`);
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
    for (const t of tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
    return { chunk: c, tf, length: tokens.length || 1 };
  });
  return { docs, df, n: chunks.length || 1 };
}

export function retrieve(
  query: string,
  index: ReturnType<typeof buildIndex>,
  k = 8
): RetrievedChunk[] {
  const qTokens = tokenize(query);
  const scored = index.docs.map(({ chunk, tf, length }) => {
    let score = 0;
    for (const qt of qTokens) {
      const f = tf.get(qt);
      if (!f) continue;
      const idf = Math.log(1 + index.n / (1 + (index.df.get(qt) ?? 0)));
      score += (f / length) * idf;
    }
    return { ...chunk, score };
  });
  return scored
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

// Splits a source file into retrieval chunks at (approximate) function/class
// boundaries. This is the RAG unit the copilot retrieves over. Heuristic
// boundary detection keeps it dependency-free; tree-sitter AST chunking is the
// roadmap upgrade for exactness.

import type { CodeChunk } from "@/lib/types";

const BOUNDARY =
  /^\s*(export\s+)?(async\s+)?(function|class|def|func|fn|public|private|protected|interface|type|const\s+\w+\s*=\s*(async\s*)?\()/;

const MAX_CHUNK_LINES = 80;

export function chunkFile(path: string, content: string): CodeChunk[] {
  const lines = content.split("\n");
  const chunks: CodeChunk[] = [];

  let start = 0;
  let symbol = deriveSymbol(path);

  const flush = (end: number, sym: string) => {
    if (end <= start) return;
    const slice = lines.slice(start, end).join("\n").trim();
    if (slice.length < 8) return;
    chunks.push({
      path,
      symbol: sym,
      startLine: start + 1,
      endLine: end,
      content: slice.slice(0, 4000),
    });
  };

  for (let i = 0; i < lines.length; i++) {
    const boundary = BOUNDARY.test(lines[i]);
    const tooLong = i - start >= MAX_CHUNK_LINES;
    if ((boundary && i > start) || tooLong) {
      flush(i, symbol);
      start = i;
      symbol = boundary ? symbolFrom(lines[i]) : deriveSymbol(path);
    }
  }
  flush(lines.length, symbol);

  return chunks.length > 0
    ? chunks
    : [
        {
          path,
          symbol: deriveSymbol(path),
          startLine: 1,
          endLine: lines.length,
          content: content.slice(0, 4000),
        },
      ];
}

function deriveSymbol(path: string): string {
  return path.split("/").pop() ?? path;
}

function symbolFrom(line: string): string {
  const m = line.match(/(?:function|class|def|func|fn|interface|type|const)\s+(\w+)/);
  return m ? m[1] : line.trim().slice(0, 40);
}

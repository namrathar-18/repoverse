// Lightweight, language-agnostic source metrics. This is deliberately a
// heuristic (regex/keyword based) rather than a full AST parse so it runs in a
// serverless function with no native dependencies. The roadmap (see PRD/SRS)
// replaces this with tree-sitter AST parsing for exactness.

// Keywords that introduce a branch — a rough proxy for cyclomatic complexity.
const BRANCH_KEYWORDS =
  /\b(if|else\s+if|for|while|case|catch|switch|elif|when)\b/g;
const BOOLEAN_OPS = /(\&\&|\|\||\?\?|\?[^.:]|\band\b|\bor\b)/g;

// Function/method declaration patterns across common languages.
const FUNCTION_PATTERNS: RegExp[] = [
  /\bfunction\b/g, // JS/TS/PHP
  /\b\w+\s*=\s*\([^)]*\)\s*=>/g, // JS/TS arrow assigned
  /\bdef\s+\w+/g, // Python/Ruby
  /\bfunc\s+\w+/g, // Go
  /\bfn\s+\w+/g, // Rust
  /\b(public|private|protected|static|final)[\w\s<>\[\]]*\s+\w+\s*\([^;{]*\)\s*\{/g, // Java/C#/C++ methods
];

export interface FileMetrics {
  loc: number;
  complexity: number;
  functionCount: number;
}

function stripNoise(source: string): string {
  // Remove block comments, line comments and string literals so keyword
  // counting is not thrown off by prose or string content.
  return source
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/[^\n]*/g, " ")
    .replace(/#[^\n]*/g, " ")
    .replace(/"(?:\\.|[^"\\])*"/g, '""')
    .replace(/'(?:\\.|[^'\\])*'/g, "''")
    .replace(/`(?:\\.|[^`\\])*`/g, "``");
}

export function computeMetrics(source: string): FileMetrics {
  const loc = source.split("\n").filter((l) => l.trim().length > 0).length;
  const code = stripNoise(source);

  const branches = (code.match(BRANCH_KEYWORDS) ?? []).length;
  const bools = (code.match(BOOLEAN_OPS) ?? []).length;
  // McCabe-style: 1 + decision points.
  const complexity = 1 + branches + bools;

  let functionCount = 0;
  for (const pat of FUNCTION_PATTERNS) {
    functionCount += (code.match(pat) ?? []).length;
  }

  return { loc, complexity, functionCount: Math.max(functionCount, 1) };
}

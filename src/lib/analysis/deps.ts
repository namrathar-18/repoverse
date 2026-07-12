// Extracts import/require relationships between files and resolves them to
// paths that exist in the analysed repo. Static, regex-based, language-aware
// enough for JS/TS and Python (the primary supported languages).

import type { DependencyEdge } from "@/lib/types";

const IMPORT_PATTERNS: RegExp[] = [
  /import\s+(?:[\s\S]*?)\s+from\s+['"]([^'"]+)['"]/g, // ES import ... from '...'
  /import\s+['"]([^'"]+)['"]/g, // side-effect import '...'
  /require\(\s*['"]([^'"]+)['"]\s*\)/g, // CommonJS require('...')
  /from\s+([\w.]+)\s+import/g, // Python: from x.y import z
  /^\s*import\s+([\w.]+)/gm, // Python: import x.y
];

function candidatePaths(fromPath: string, spec: string): string[] {
  // Only resolve relative-ish specifiers; bare package names are external.
  const dir = fromPath.split("/").slice(0, -1).join("/");
  const out: string[] = [];

  if (spec.startsWith(".")) {
    const joined = normalise(`${dir}/${spec}`);
    out.push(joined);
    for (const ext of ["ts", "tsx", "js", "jsx", "py", "go", "rs"]) {
      out.push(`${joined}.${ext}`);
      out.push(`${joined}/index.${ext}`);
      out.push(`${joined}/__init__.${ext}`);
    }
  } else if (spec.includes(".") && !spec.includes("/")) {
    // Python dotted module: x.y.z -> x/y/z
    const asPath = spec.replace(/\./g, "/");
    out.push(`${asPath}.py`);
    out.push(`${asPath}/__init__.py`);
  }
  return out;
}

function normalise(p: string): string {
  const parts: string[] = [];
  for (const seg of p.split("/")) {
    if (seg === "" || seg === ".") continue;
    if (seg === "..") parts.pop();
    else parts.push(seg);
  }
  return parts.join("/");
}

export function extractEdges(
  files: { path: string; content: string }[]
): DependencyEdge[] {
  const known = new Set(files.map((f) => f.path));
  const edges: DependencyEdge[] = [];
  const seen = new Set<string>();

  for (const file of files) {
    for (const pat of IMPORT_PATTERNS) {
      pat.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = pat.exec(file.content)) !== null) {
        const spec = m[1];
        if (!spec) continue;
        for (const cand of candidatePaths(file.path, spec)) {
          if (known.has(cand) && cand !== file.path) {
            const key = `${file.path}->${cand}`;
            if (!seen.has(key)) {
              seen.add(key);
              edges.push({ from: file.path, to: cand });
            }
            break;
          }
        }
      }
    }
  }
  return edges;
}

// Maps file extensions to a display language and marks which files are
// "source" files worth analysing. Kept deliberately small and dependency-free
// so it runs anywhere (including serverless).

const EXT_LANGUAGE: Record<string, string> = {
  ts: "TypeScript",
  tsx: "TypeScript",
  js: "JavaScript",
  jsx: "JavaScript",
  mjs: "JavaScript",
  cjs: "JavaScript",
  py: "Python",
  go: "Go",
  rs: "Rust",
  java: "Java",
  kt: "Kotlin",
  rb: "Ruby",
  php: "PHP",
  c: "C",
  h: "C",
  cpp: "C++",
  cc: "C++",
  hpp: "C++",
  cs: "C#",
  swift: "Swift",
  scala: "Scala",
  vue: "Vue",
  svelte: "Svelte",
};

// Colours (hex ints) per language, used by the 3D city.
export const LANGUAGE_COLOR: Record<string, number> = {
  TypeScript: 0x3178c6,
  JavaScript: 0xf7df1e,
  Python: 0x3776ab,
  Go: 0x00add8,
  Rust: 0xdea584,
  Java: 0xb07219,
  Kotlin: 0xa97bff,
  Ruby: 0xcc342d,
  PHP: 0x777bb4,
  C: 0x555555,
  "C++": 0xf34b7d,
  "C#": 0x178600,
  Swift: 0xf05138,
  Scala: 0xc22d40,
  Vue: 0x41b883,
  Svelte: 0xff3e00,
  Other: 0x8b98a5,
};

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  "out",
  "vendor",
  "__pycache__",
  ".venv",
  "venv",
  "target",
  "coverage",
  ".idea",
  ".vscode",
]);

export function extensionOf(path: string): string {
  const base = path.split("/").pop() ?? "";
  const dot = base.lastIndexOf(".");
  return dot >= 0 ? base.slice(dot + 1).toLowerCase() : "";
}

export function languageOf(path: string): string {
  return EXT_LANGUAGE[extensionOf(path)] ?? "Other";
}

export function isSourceFile(path: string): boolean {
  if (path.split("/").some((seg) => IGNORED_DIRS.has(seg))) return false;
  const ext = extensionOf(path);
  return ext in EXT_LANGUAGE;
}

export function colorForLanguage(language: string): number {
  return LANGUAGE_COLOR[language] ?? LANGUAGE_COLOR.Other;
}

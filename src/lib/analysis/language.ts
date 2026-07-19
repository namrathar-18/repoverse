// Language + technology detection. Dependency-free so it runs anywhere
// (including serverless). `languageOf` recognises a broad set of languages and
// file types for the distribution; `isCodeFile` marks the narrower set worth
// deep-analysing (metrics, RAG, city buildings).

const EXT_LANGUAGE: Record<string, string> = {
  // programming languages
  ts: "TypeScript",
  tsx: "TypeScript",
  mts: "TypeScript",
  cts: "TypeScript",
  js: "JavaScript",
  jsx: "JavaScript",
  mjs: "JavaScript",
  cjs: "JavaScript",
  py: "Python",
  pyi: "Python",
  go: "Go",
  rs: "Rust",
  java: "Java",
  kt: "Kotlin",
  kts: "Kotlin",
  rb: "Ruby",
  php: "PHP",
  c: "C",
  h: "C",
  cpp: "C++",
  cc: "C++",
  cxx: "C++",
  hpp: "C++",
  hh: "C++",
  cs: "C#",
  swift: "Swift",
  scala: "Scala",
  sc: "Scala",
  m: "Objective-C",
  mm: "Objective-C",
  dart: "Dart",
  lua: "Lua",
  r: "R",
  jl: "Julia",
  ex: "Elixir",
  exs: "Elixir",
  erl: "Erlang",
  clj: "Clojure",
  cljs: "Clojure",
  hs: "Haskell",
  ml: "OCaml",
  fs: "F#",
  fsx: "F#",
  vb: "Visual Basic",
  groovy: "Groovy",
  gradle: "Gradle",
  pl: "Perl",
  pm: "Perl",
  sol: "Solidity",
  zig: "Zig",
  nim: "Nim",
  // shells & scripts
  sh: "Shell",
  bash: "Shell",
  zsh: "Shell",
  fish: "Shell",
  ps1: "PowerShell",
  bat: "Batch",
  cmd: "Batch",
  // web / markup
  html: "HTML",
  htm: "HTML",
  vue: "Vue",
  svelte: "Svelte",
  astro: "Astro",
  ejs: "Templates",
  hbs: "Templates",
  handlebars: "Templates",
  pug: "Templates",
  jinja: "Templates",
  jinja2: "Templates",
  // styles
  css: "CSS",
  scss: "Sass",
  sass: "Sass",
  less: "Less",
  styl: "Stylus",
  // data / config
  json: "JSON",
  json5: "JSON",
  jsonc: "JSON",
  yaml: "YAML",
  yml: "YAML",
  toml: "TOML",
  xml: "XML",
  ini: "Config",
  cfg: "Config",
  conf: "Config",
  properties: "Config",
  env: "Config",
  csv: "Data",
  tsv: "Data",
  graphql: "GraphQL",
  gql: "GraphQL",
  proto: "Protobuf",
  sql: "SQL",
  prisma: "Prisma",
  // docs
  md: "Markdown",
  mdx: "Markdown",
  markdown: "Markdown",
  rst: "reStructuredText",
  tex: "LaTeX",
  // infra / notebooks
  tf: "Terraform",
  tfvars: "Terraform",
  ipynb: "Jupyter",
};

// Whole-filename matches (extension-less or ambiguous files).
const FILENAME_LANGUAGE: Record<string, string> = {
  dockerfile: "Docker",
  "docker-compose.yml": "Docker",
  "docker-compose.yaml": "Docker",
  makefile: "Makefile",
  "cmakelists.txt": "CMake",
  gemfile: "Ruby",
  rakefile: "Ruby",
  procfile: "Config",
  ".gitignore": "Config",
  ".env": "Config",
  ".editorconfig": "Config",
};

// The set of languages we deep-analyse (metrics + RAG + city buildings).
const CODE_LANGUAGES = new Set([
  "TypeScript",
  "JavaScript",
  "Python",
  "Go",
  "Rust",
  "Java",
  "Kotlin",
  "Ruby",
  "PHP",
  "C",
  "C++",
  "C#",
  "Swift",
  "Scala",
  "Objective-C",
  "Dart",
  "Lua",
  "Elixir",
  "Erlang",
  "Clojure",
  "Haskell",
  "Solidity",
  "Vue",
  "Svelte",
  "Astro",
]);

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
  Astro: 0xff5d01,
  "Objective-C": 0x438eff,
  Dart: 0x00b4ab,
  Lua: 0x000080,
  Elixir: 0x6e4a7e,
  Haskell: 0x5e5086,
  Solidity: 0x363636,
  HTML: 0xe34c26,
  CSS: 0x563d7c,
  Sass: 0xcf649a,
  Less: 0x1d365d,
  JSON: 0x8bbd3f,
  YAML: 0xcb171e,
  TOML: 0x9c4221,
  XML: 0x0060ac,
  SQL: 0xe38c00,
  Prisma: 0x2d3748,
  GraphQL: 0xe10098,
  Shell: 0x89e051,
  PowerShell: 0x012456,
  Markdown: 0x083fa1,
  Docker: 0x2496ed,
  Terraform: 0x7b42bc,
  Jupyter: 0xda5b0b,
  Config: 0x6b7280,
  Data: 0x7a869a,
  Templates: 0xa97bff,
  Makefile: 0x427819,
  Gradle: 0x02303a,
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
  ".turbo",
  ".cache",
  "bin",
  "obj",
]);

export function extensionOf(path: string): string {
  const base = path.split("/").pop() ?? "";
  const dot = base.lastIndexOf(".");
  return dot >= 0 ? base.slice(dot + 1).toLowerCase() : "";
}

export function inIgnoredDir(path: string): boolean {
  return path.split("/").some((seg) => IGNORED_DIRS.has(seg));
}

// Recognised language for a path, or null if unrecognised (binary, lockfile…).
export function detectLanguage(path: string): string | null {
  const base = (path.split("/").pop() ?? "").toLowerCase();
  if (base in FILENAME_LANGUAGE) return FILENAME_LANGUAGE[base];
  if (base.startsWith("dockerfile")) return "Docker";
  if (/^\.env(\.|$)/.test(base)) return "Config";
  const ext = extensionOf(path);
  if (ext === "lock") return null;
  return EXT_LANGUAGE[ext] ?? null;
}

// Back-compat: never returns null (falls back to "Other").
export function languageOf(path: string): string {
  return detectLanguage(path) ?? "Other";
}

// Files we deep-analyse (metrics, dependency graph, RAG, city buildings).
export function isCodeFile(path: string): boolean {
  if (inIgnoredDir(path)) return false;
  const lang = detectLanguage(path);
  return lang !== null && CODE_LANGUAGES.has(lang);
}

// Legacy alias kept for existing imports.
export const isSourceFile = isCodeFile;

export function colorForLanguage(language: string): number {
  return LANGUAGE_COLOR[language] ?? LANGUAGE_COLOR.Other;
}

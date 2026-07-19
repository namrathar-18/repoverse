// Detects frameworks, libraries, and tooling from manifest files + which
// languages/config files are present. Purely heuristic and dependency-free.

export interface ManifestFiles {
  [path: string]: string; // relative path -> content
}

// npm/pnpm/yarn dependency name -> display technology.
const NPM_TECH: Record<string, string> = {
  react: "React",
  "react-dom": "React",
  next: "Next.js",
  vue: "Vue",
  "@angular/core": "Angular",
  svelte: "Svelte",
  "@sveltejs/kit": "SvelteKit",
  astro: "Astro",
  "solid-js": "SolidJS",
  express: "Express",
  fastify: "Fastify",
  "@nestjs/core": "NestJS",
  koa: "Koa",
  "socket.io": "Socket.IO",
  graphql: "GraphQL",
  "@apollo/server": "Apollo",
  prisma: "Prisma",
  "@prisma/client": "Prisma",
  mongoose: "MongoDB",
  typeorm: "TypeORM",
  sequelize: "Sequelize",
  tailwindcss: "Tailwind CSS",
  "styled-components": "styled-components",
  redux: "Redux",
  zustand: "Zustand",
  "@tanstack/react-query": "React Query",
  three: "Three.js",
  "@react-three/fiber": "React Three Fiber",
  typescript: "TypeScript",
  vite: "Vite",
  webpack: "Webpack",
  jest: "Jest",
  vitest: "Vitest",
  "@playwright/test": "Playwright",
  cypress: "Cypress",
  eslint: "ESLint",
  electron: "Electron",
  "react-native": "React Native",
  stripe: "Stripe",
};

// Python requirement/name fragment -> technology.
const PY_TECH: Record<string, string> = {
  django: "Django",
  flask: "Flask",
  fastapi: "FastAPI",
  numpy: "NumPy",
  pandas: "pandas",
  torch: "PyTorch",
  tensorflow: "TensorFlow",
  scikit: "scikit-learn",
  "sklearn": "scikit-learn",
  transformers: "Hugging Face",
  langchain: "LangChain",
  sqlalchemy: "SQLAlchemy",
  pydantic: "Pydantic",
  celery: "Celery",
  pytest: "pytest",
  uvicorn: "Uvicorn",
  scrapy: "Scrapy",
};

function addFromRecord(
  found: Set<string>,
  names: string[],
  table: Record<string, string>
) {
  for (const name of names) {
    const key = name.toLowerCase();
    if (table[key]) found.add(table[key]);
    else {
      // fuzzy contains for python-style pinned deps ("Flask==2.0")
      for (const frag in table) {
        if (key.includes(frag)) found.add(table[frag]);
      }
    }
  }
}

export function detectTechnologies(
  manifests: ManifestFiles,
  languagesPresent: Set<string>
): string[] {
  const found = new Set<string>();

  for (const [path, content] of Object.entries(manifests)) {
    const base = (path.split("/").pop() ?? "").toLowerCase();

    if (base === "package.json") {
      try {
        const pkg = JSON.parse(content) as {
          dependencies?: Record<string, string>;
          devDependencies?: Record<string, string>;
        };
        const deps = Object.keys({
          ...(pkg.dependencies ?? {}),
          ...(pkg.devDependencies ?? {}),
        });
        addFromRecord(found, deps, NPM_TECH);
        found.add("Node.js");
      } catch {
        /* ignore malformed */
      }
    } else if (base === "requirements.txt" || base === "pipfile") {
      const names = content
        .split("\n")
        .map((l) => l.trim().split(/[=<>!~\[ ]/)[0])
        .filter(Boolean);
      addFromRecord(found, names, PY_TECH);
    } else if (base === "pyproject.toml") {
      addFromRecord(found, content.split(/[\n"',=]/), PY_TECH);
    } else if (base === "go.mod") {
      found.add("Go modules");
      if (/gin-gonic\/gin/.test(content)) found.add("Gin");
      if (/labstack\/echo/.test(content)) found.add("Echo");
      if (/gofiber\/fiber/.test(content)) found.add("Fiber");
    } else if (base === "cargo.toml") {
      found.add("Cargo");
      if (/actix-web/.test(content)) found.add("Actix");
      if (/\btokio\b/.test(content)) found.add("Tokio");
      if (/\baxum\b/.test(content)) found.add("Axum");
    } else if (base === "pom.xml" || base === "build.gradle" || base === "build.gradle.kts") {
      found.add("Maven/Gradle");
      if (/spring/i.test(content)) found.add("Spring");
    } else if (base === "gemfile") {
      if (/rails/.test(content)) found.add("Ruby on Rails");
      if (/sinatra/.test(content)) found.add("Sinatra");
    } else if (base === "composer.json") {
      if (/laravel/.test(content)) found.add("Laravel");
      if (/symfony/.test(content)) found.add("Symfony");
    } else if (base === "pubspec.yaml") {
      found.add("Flutter");
    }
  }

  // Infra / language-derived signals.
  if (languagesPresent.has("Docker")) found.add("Docker");
  if (languagesPresent.has("Terraform")) found.add("Terraform");
  if (languagesPresent.has("GraphQL")) found.add("GraphQL");
  if (languagesPresent.has("Prisma")) found.add("Prisma");
  if (manifests[".github/workflows"]) found.add("GitHub Actions");

  return [...found].sort();
}

// Manifest filenames we capture during extraction for tech detection.
export const MANIFEST_FILES = new Set([
  "package.json",
  "requirements.txt",
  "pipfile",
  "pyproject.toml",
  "go.mod",
  "cargo.toml",
  "pom.xml",
  "build.gradle",
  "build.gradle.kts",
  "gemfile",
  "composer.json",
  "pubspec.yaml",
]);

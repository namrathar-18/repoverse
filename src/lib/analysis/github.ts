// Fetches repository content from GitHub without cloning, so it runs in a
// serverless function. Downloads the tarball once and streams it through gunzip
// + tar extraction entirely in memory (no disk writes), applying size and file
// caps. Also mines recent commit history for per-file churn.

import zlib from "node:zlib";
import { Readable } from "node:stream";
import { extract } from "tar-stream";
import { detectLanguage, isCodeFile, inIgnoredDir } from "./language";
import { MANIFEST_FILES } from "./technologies";

export interface RawFile {
  path: string;
  content: string;
}

export interface RepoContent {
  files: RawFile[];
  truncated: boolean;
  languageCounts: Record<string, number>;
  manifests: Record<string, string>;
}

export interface RepoMeta {
  owner: string;
  name: string;
  defaultBranch: string;
}

const MAX_FILES = 700;
const MAX_FILE_BYTES = 200 * 1024; // 200 KB per file
const MAX_TOTAL_BYTES = 40 * 1024 * 1024; // 40 MB decompressed budget

function ghHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "RepoVerse",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

export function parseRepoUrl(url: string): { owner: string; name: string } {
  const cleaned = url.trim().replace(/\.git$/, "").replace(/\/+$/, "");
  const m = cleaned.match(
    /^https?:\/\/github\.com\/([\w.-]+)\/([\w.-]+)(?:\/.*)?$/i
  );
  if (!m) {
    throw new Error(
      "Please enter a valid public GitHub repository URL, e.g. https://github.com/owner/repo"
    );
  }
  return { owner: m[1], name: m[2] };
}

export async function getRepoMeta(
  owner: string,
  name: string
): Promise<RepoMeta> {
  const res = await fetch(`https://api.github.com/repos/${owner}/${name}`, {
    headers: ghHeaders(),
  });
  if (res.status === 404) throw new Error("Repository not found or is private.");
  if (!res.ok) throw new Error(`GitHub API error (${res.status}).`);
  const data = (await res.json()) as {
    default_branch: string;
    size: number;
  };
  return { owner, name, defaultBranch: data.default_branch };
}

export async function fetchRepoFiles(meta: RepoMeta): Promise<RepoContent> {
  const url = `https://api.github.com/repos/${meta.owner}/${meta.name}/tarball/${meta.defaultBranch}`;
  const res = await fetch(url, { headers: ghHeaders() });
  if (!res.ok || !res.body) {
    throw new Error(`Could not download repository archive (${res.status}).`);
  }

  const nodeStream = Readable.fromWeb(res.body as any);
  const gunzip = zlib.createGunzip();
  const tar = extract();

  const files: RawFile[] = [];
  const languageCounts: Record<string, number> = {};
  const manifests: Record<string, string> = {};
  let truncated = false;
  let totalBytes = 0;

  const done = new Promise<void>((resolve, reject) => {
    tar.on("entry", (header, stream, next) => {
      // Tarball paths are prefixed with "<owner>-<repo>-<sha>/". Strip it.
      const rel = header.name.split("/").slice(1).join("/");

      const skipEntry = () => {
        stream.resume();
        stream.on("end", next);
      };

      if (header.type !== "file" || !rel || inIgnoredDir(rel)) {
        return skipEntry();
      }

      // Tally EVERY recognised file for the language distribution.
      const lang = detectLanguage(rel);
      if (lang) languageCounts[lang] = (languageCounts[lang] ?? 0) + 1;
      if (rel.startsWith(".github/workflows/")) manifests[".github/workflows"] = "1";

      const base = (rel.split("/").pop() ?? "").toLowerCase();
      const isManifest = MANIFEST_FILES.has(base) && Object.keys(manifests).length < 40;
      const wantCode =
        isCodeFile(rel) && files.length < MAX_FILES && totalBytes < MAX_TOTAL_BYTES;

      if (!wantCode && !isManifest) {
        if (isCodeFile(rel) && files.length >= MAX_FILES) truncated = true;
        return skipEntry();
      }

      const chunks: Buffer[] = [];
      let size = 0;
      let skip = false;
      stream.on("data", (c: Buffer) => {
        size += c.length;
        if (size > MAX_FILE_BYTES) skip = true;
        if (!skip) chunks.push(c);
      });
      stream.on("end", () => {
        if (!skip) {
          const content = Buffer.concat(chunks).toString("utf8");
          if (isManifest) manifests[rel] = content;
          if (wantCode) {
            totalBytes += size;
            files.push({ path: rel, content });
          }
        }
        next();
      });
      stream.on("error", reject);
    });
    tar.on("finish", resolve);
    tar.on("error", reject);
  });

  nodeStream.pipe(gunzip).pipe(tar);
  await done;

  if (files.length === 0) {
    throw new Error("No supported source files found in this repository.");
  }
  return { files, truncated, languageCounts, manifests };
}

// Approximate per-file churn + author count from recent commit history.
export async function fetchChurn(
  meta: RepoMeta
): Promise<{ churn: Map<string, number>; authors: Map<string, Set<string>> }> {
  const churn = new Map<string, number>();
  const authors = new Map<string, Set<string>>();

  for (let page = 1; page <= 3; page++) {
    const res = await fetch(
      `https://api.github.com/repos/${meta.owner}/${meta.name}/commits?per_page=100&page=${page}`,
      { headers: ghHeaders() }
    );
    if (!res.ok) break;
    const commits = (await res.json()) as Array<{
      sha: string;
      author: { login: string } | null;
      commit: { author: { name: string } };
    }>;
    if (commits.length === 0) break;

    // Fetch file lists for a bounded number of commits to stay fast.
    const slice = commits.slice(0, 40);
    await Promise.all(
      slice.map(async (c) => {
        const detail = await fetch(
          `https://api.github.com/repos/${meta.owner}/${meta.name}/commits/${c.sha}`,
          { headers: ghHeaders() }
        );
        if (!detail.ok) return;
        const data = (await detail.json()) as {
          files?: Array<{ filename: string }>;
        };
        const who = c.author?.login ?? c.commit.author.name;
        for (const f of data.files ?? []) {
          churn.set(f.filename, (churn.get(f.filename) ?? 0) + 1);
          if (!authors.has(f.filename)) authors.set(f.filename, new Set());
          authors.get(f.filename)!.add(who);
        }
      })
    );
    if (commits.length < 100) break;
  }
  return { churn, authors };
}

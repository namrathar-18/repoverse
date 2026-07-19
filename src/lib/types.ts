// Shared domain types for RepoVerse.

export interface FileNode {
  path: string;
  dir: string;
  name: string;
  language: string;
  loc: number;
  complexity: number;
  functionCount: number;
  churn: number;
  authorCount: number;
  risk: number;
  riskReasons: string[];
}

export interface DependencyEdge {
  from: string;
  to: string;
}

export interface Building {
  path: string;
  // Treemap footprint (normalised world units).
  x: number;
  z: number;
  w: number;
  d: number;
  // Encodings.
  height: number;
  churn: number;
  risk: number;
  language: string;
}

export interface District {
  dir: string;
  x: number;
  z: number;
  w: number;
  d: number;
  depth: number;
}

export interface CityLayout {
  buildings: Building[];
  districts: District[];
  bounds: { w: number; d: number };
}

export interface CodeChunk {
  path: string;
  symbol: string;
  startLine: number;
  endLine: number;
  content: string;
}

export interface RepoAnalysis {
  repo: {
    owner: string;
    name: string;
    url: string;
    defaultBranch: string;
    fileCount: number;
    truncated: boolean;
  };
  summary: string;
  files: FileNode[];
  edges: DependencyEdge[];
  layout: CityLayout;
  chunks: CodeChunk[];
  issues: Issue[];
  technologies: string[];
  stats: {
    totalLoc: number;
    languages: Record<string, number>;
    analyzedAt: string;
    healthScore: number; // 0–100, higher is healthier
    issueCounts: { high: number; medium: number; low: number };
  };
}

export type IssueSeverity = "high" | "medium" | "low";

export interface Issue {
  kind: string; // e.g. "secret", "circular-dependency", "long-function"
  severity: IssueSeverity;
  path: string;
  line?: number;
  message: string;
}

export interface ChatCitation {
  path: string;
  reason: string;
}

export interface ChatResponse {
  answer: string;
  citations: ChatCitation[];
  highlightPaths: string[];
}

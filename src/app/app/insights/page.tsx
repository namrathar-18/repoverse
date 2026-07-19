export const dynamic = "force-dynamic";
import Link from "next/link";
import { requireUser } from "@/lib/auth/user";
import { prisma } from "@/lib/db";
import { colorForLanguage } from "@/lib/analysis/language";

export const metadata = { title: "Insights · RepoVerse" };

function hex(n: number) {
  return `#${n.toString(16).padStart(6, "0")}`;
}

function healthColor(h: number) {
  return h >= 70 ? "#34d399" : h >= 40 ? "#fbbf24" : "#f87171";
}

export default async function InsightsPage() {
  const user = await requireUser();
  const projects = await prisma.project.findMany({
    where: { userId: user.id },
    orderBy: { avgRisk: "desc" },
    select: {
      id: true,
      owner: true,
      name: true,
      fileCount: true,
      totalLoc: true,
      avgRisk: true,
      healthScore: true,
      issueCount: true,
      languages: true,
    },
  });

  if (projects.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-16 text-center text-muted">
        <h1 className="text-2xl font-bold text-body">Insights</h1>
        <p className="mt-2">
          Analyze a repository to unlock language, risk, and health insights.
        </p>
        <Link
          href="/app/explorer"
          className="mt-5 inline-block rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-black"
        >
          Analyze a repo
        </Link>
      </div>
    );
  }

  // Aggregates.
  const langTotals: Record<string, number> = {};
  for (const p of projects) {
    const langs = (p.languages as Record<string, number>) ?? {};
    for (const [l, n] of Object.entries(langs)) {
      langTotals[l] = (langTotals[l] ?? 0) + n;
    }
  }
  const langRows = Object.entries(langTotals).sort((a, b) => b[1] - a[1]);
  const langMax = Math.max(...langRows.map(([, n]) => n), 1);
  const langTotalFiles = langRows.reduce((s, [, n]) => s + n, 0) || 1;

  const totalLoc = projects.reduce((s, p) => s + p.totalLoc, 0);
  const totalIssues = projects.reduce((s, p) => s + p.issueCount, 0);
  const avgHealth = Math.round(
    projects.reduce((s, p) => s + p.healthScore, 0) / projects.length
  );

  const riskRows = projects.slice(0, 8);
  const healthRows = [...projects].sort((a, b) => a.healthScore - b.healthScore).slice(0, 8);
  const issueRows = [...projects].sort((a, b) => b.issueCount - a.issueCount).slice(0, 8);
  const issueMax = Math.max(...issueRows.map((p) => p.issueCount), 1);

  const tiles = [
    { label: "Repositories", value: projects.length.toString() },
    { label: "Avg health", value: `${avgHealth}` },
    { label: "Total issues", value: totalIssues.toLocaleString() },
    { label: "Lines analyzed", value: totalLoc.toLocaleString() },
  ];

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <h1 className="text-2xl font-bold">Insights</h1>
      <p className="text-sm text-muted">
        Aggregated across {projects.length} analyzed{" "}
        {projects.length === 1 ? "repository" : "repositories"}.
      </p>

      {/* summary tiles */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-xl border border-hair bg-surface/60 p-5">
            <div className="text-3xl font-bold">{t.value}</div>
            <div className="mt-1 text-sm text-muted">{t.label}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* language distribution */}
        <div className="rounded-xl border border-hair bg-surface/60 p-5">
          <h2 className="font-semibold">Language distribution</h2>
          {/* stacked bar */}
          <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-surface-2">
            {langRows.map(([lang, n]) => (
              <div
                key={lang}
                title={`${lang}: ${n}`}
                style={{
                  width: `${(n / langTotalFiles) * 100}%`,
                  background: hex(colorForLanguage(lang)),
                }}
              />
            ))}
          </div>
          <div className="mt-4 space-y-3">
            {langRows.map(([lang, n]) => (
              <div key={lang}>
                <div className="flex justify-between text-xs text-muted">
                  <span className="flex items-center gap-2">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-sm"
                      style={{ background: hex(colorForLanguage(lang)) }}
                    />
                    {lang}
                  </span>
                  <span>
                    {n} files · {((n / langTotalFiles) * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface-2">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(n / langMax) * 100}%`,
                      background: hex(colorForLanguage(lang)),
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* riskiest */}
        <div className="rounded-xl border border-hair bg-surface/60 p-5">
          <h2 className="font-semibold">Riskiest repositories</h2>
          <div className="mt-4 space-y-3">
            {riskRows.map((p) => (
              <Link key={p.id} href={`/app/projects/${p.id}`} className="block">
                <div className="flex justify-between text-xs text-muted">
                  <span className="truncate">
                    {p.owner}/{p.name}
                  </span>
                  <span>{(p.avgRisk * 100).toFixed(0)}%</span>
                </div>
                <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${p.avgRisk * 100}%`,
                      background: "linear-gradient(90deg,#22d3ee,#f59e0b,#ef4444)",
                    }}
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* health scores */}
        <div className="rounded-xl border border-hair bg-surface/60 p-5">
          <h2 className="font-semibold">Repository health</h2>
          <div className="mt-4 space-y-3">
            {healthRows.map((p) => (
              <Link key={p.id} href={`/app/projects/${p.id}`} className="block">
                <div className="flex justify-between text-xs text-muted">
                  <span className="truncate">
                    {p.owner}/{p.name}
                  </span>
                  <span>{Math.round(p.healthScore)}/100</span>
                </div>
                <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${p.healthScore}%`,
                      background: healthColor(p.healthScore),
                    }}
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* most issues */}
        <div className="rounded-xl border border-hair bg-surface/60 p-5">
          <h2 className="font-semibold">Most issues detected</h2>
          <div className="mt-4 space-y-3">
            {issueRows.map((p) => (
              <Link key={p.id} href={`/app/projects/${p.id}`} className="block">
                <div className="flex justify-between text-xs text-muted">
                  <span className="truncate">
                    {p.owner}/{p.name}
                  </span>
                  <span>{p.issueCount} issues</span>
                </div>
                <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${(p.issueCount / issueMax) * 100}%` }}
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

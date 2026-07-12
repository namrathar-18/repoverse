import Link from "next/link";
import { requireUser } from "@/lib/auth/user";
import { prisma } from "@/lib/db";
import { colorForLanguage } from "@/lib/analysis/language";

export const metadata = { title: "Insights · RepoVerse" };

function hex(n: number) {
  return `#${n.toString(16).padStart(6, "0")}`;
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
      avgRisk: true,
      languages: true,
    },
  });

  if (projects.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-16 text-center text-slate-400">
        <h1 className="text-2xl font-bold text-slate-100">Insights</h1>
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

  // Aggregate language file counts across all projects.
  const langTotals: Record<string, number> = {};
  for (const p of projects) {
    const langs = (p.languages as Record<string, number>) ?? {};
    for (const [l, n] of Object.entries(langs)) {
      langTotals[l] = (langTotals[l] ?? 0) + n;
    }
  }
  const langRows = Object.entries(langTotals).sort((a, b) => b[1] - a[1]);
  const langMax = Math.max(...langRows.map(([, n]) => n), 1);

  const riskRows = projects.slice(0, 8);

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <h1 className="text-2xl font-bold">Insights</h1>
      <p className="text-sm text-slate-400">
        Aggregated across {projects.length} analyzed{" "}
        {projects.length === 1 ? "repository" : "repositories"}.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* language distribution */}
        <div className="rounded-xl border border-edge bg-panel/40 p-5">
          <h2 className="font-semibold">Language distribution</h2>
          <div className="mt-4 space-y-3">
            {langRows.map(([lang, n]) => (
              <div key={lang}>
                <div className="flex justify-between text-xs text-slate-400">
                  <span>{lang}</span>
                  <span>{n} files</span>
                </div>
                <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-black/40">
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

        {/* risk leaderboard */}
        <div className="rounded-xl border border-edge bg-panel/40 p-5">
          <h2 className="font-semibold">Riskiest repositories</h2>
          <div className="mt-4 space-y-3">
            {riskRows.map((p) => (
              <Link
                key={p.id}
                href={`/app/projects/${p.id}`}
                className="block"
              >
                <div className="flex justify-between text-xs text-slate-400">
                  <span className="truncate">
                    {p.owner}/{p.name}
                  </span>
                  <span>{(p.avgRisk * 100).toFixed(0)}%</span>
                </div>
                <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-black/40">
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
      </div>
    </div>
  );
}

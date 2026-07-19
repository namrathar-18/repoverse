export const dynamic = "force-dynamic";
import Link from "next/link";
import { requireUser } from "@/lib/auth/user";
import { prisma } from "@/lib/db";
import { usageThisMonth } from "@/lib/usage";
import { planConfig } from "@/lib/plans";

function pct(used: number, limit: number) {
  if (limit === -1) return 0;
  return Math.min(100, (used / Math.max(limit, 1)) * 100);
}

export default async function Dashboard() {
  const user = await requireUser();
  const cfg = planConfig(user.plan);

  const [projects, usage, agg] = await Promise.all([
    prisma.project.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        owner: true,
        name: true,
        fileCount: true,
        avgRisk: true,
        createdAt: true,
      },
    }),
    usageThisMonth(user.id),
    prisma.project.aggregate({
      where: { userId: user.id },
      _count: { _all: true },
      _sum: { fileCount: true, totalLoc: true, issueCount: true },
      _avg: { healthScore: true },
    }),
  ]);

  const meters = [
    {
      label: "Analyses this month",
      used: usage.ANALYZE,
      limit: cfg.analysesPerMonth,
    },
    {
      label: "Copilot questions this month",
      used: usage.CHAT,
      limit: cfg.chatsPerMonth,
    },
  ];

  const avgHealth = Math.round(agg._avg.healthScore ?? 0);
  const stats = [
    { label: "Projects", value: agg._count._all },
    { label: "Files analyzed", value: (agg._sum.fileCount ?? 0).toLocaleString() },
    { label: "Lines of code", value: (agg._sum.totalLoc ?? 0).toLocaleString() },
    {
      label: "Avg health / issues",
      value: `${avgHealth || "—"} · ${agg._sum.issueCount ?? 0}`,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            Welcome{user.name ? `, ${user.name.split(" ")[0]}` : ""}
          </h1>
          <p className="text-sm text-muted">
            Here&apos;s what&apos;s happening in your workspace.
          </p>
        </div>
        <Link
          href="/app/explorer"
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-black hover:brightness-110"
        >
          + New analysis
        </Link>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-edge bg-panel/40 p-5">
            <div className="text-3xl font-bold">{s.value}</div>
            <div className="mt-1 text-sm text-muted">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {meters.map((m) => (
          <div key={m.label} className="rounded-xl border border-edge bg-panel/40 p-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-body">{m.label}</span>
              <span className="text-muted">
                {m.used}
                {m.limit === -1 ? " / ∞" : ` / ${m.limit}`}
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-accent"
                style={{ width: `${pct(m.used, m.limit)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Recent projects</h2>
          <Link href="/app/projects" className="text-sm text-accent hover:underline">
            View all
          </Link>
        </div>
        {projects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-edge p-10 text-center text-muted">
            No projects yet.{" "}
            <Link href="/app/explorer" className="text-accent hover:underline">
              Analyze your first repo →
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-edge overflow-hidden rounded-xl border border-edge bg-panel/40">
            {projects.map((p) => (
              <Link
                key={p.id}
                href={`/app/projects/${p.id}`}
                className="flex items-center justify-between px-5 py-3 hover:bg-surface-2"
              >
                <div>
                  <div className="font-medium">
                    {p.owner}/{p.name}
                  </div>
                  <div className="text-xs text-faint">
                    {p.fileCount} files · {new Date(p.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <span
                  className="rounded-full px-2 py-0.5 text-xs"
                  style={{
                    background: `rgba(239,68,68,${0.15 + p.avgRisk * 0.5})`,
                    color: "#fca5a5",
                  }}
                >
                  risk {(p.avgRisk * 100).toFixed(0)}%
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

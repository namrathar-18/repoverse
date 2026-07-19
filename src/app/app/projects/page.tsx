export const dynamic = "force-dynamic";
import Link from "next/link";
import { requireUser } from "@/lib/auth/user";
import { prisma } from "@/lib/db";

export const metadata = { title: "Projects · RepoVerse" };

export default async function ProjectsPage() {
  const user = await requireUser();
  const projects = await prisma.project.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      owner: true,
      name: true,
      repoUrl: true,
      fileCount: true,
      totalLoc: true,
      edgeCount: true,
      avgRisk: true,
      healthScore: true,
      issueCount: true,
      createdAt: true,
    },
  });

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          <p className="text-sm text-muted">
            Every repository you&apos;ve analyzed, saved to your workspace.
          </p>
        </div>
        <Link
          href="/app/explorer"
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-black hover:brightness-110"
        >
          + New analysis
        </Link>
      </div>

      {projects.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-edge p-12 text-center text-muted">
          You haven&apos;t analyzed any repositories yet.
          <div className="mt-3">
            <Link
              href="/app/explorer"
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-black"
            >
              Analyze a repo
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {projects.map((p) => (
            <Link
              key={p.id}
              href={`/app/projects/${p.id}`}
              className="rounded-xl border border-edge bg-panel/40 p-5 transition hover:border-accent/40"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">
                  {p.owner}/{p.name}
                </h2>
                <span
                  className="rounded-full px-2 py-0.5 text-xs"
                  style={{
                    background: `rgba(239,68,68,${0.15 + p.avgRisk * 0.5})`,
                    color: "#fca5a5",
                  }}
                >
                  {(p.avgRisk * 100).toFixed(0)}% risk
                </span>
              </div>
              <div className="mt-3 flex gap-4 text-xs text-muted">
                <span>{p.fileCount} files</span>
                <span>{p.totalLoc.toLocaleString()} LOC</span>
                <span>{p.edgeCount} deps</span>
                {p.healthScore > 0 && (
                  <span
                    className={
                      p.healthScore >= 70
                        ? "text-emerald-700 dark:text-emerald-300"
                        : p.healthScore >= 40
                        ? "text-amber-700 dark:text-amber-300"
                        : "text-red-600 dark:text-red-300"
                    }
                  >
                    health {Math.round(p.healthScore)}
                  </span>
                )}
                {p.issueCount > 0 && <span>{p.issueCount} issues</span>}
              </div>
              <div className="mt-2 text-xs text-faint">
                {new Date(p.createdAt).toLocaleString()}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

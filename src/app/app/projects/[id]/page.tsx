export const dynamic = "force-dynamic";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/user";
import { prisma } from "@/lib/db";
import ProjectView from "@/components/ProjectView";
import ExportMenu from "@/components/ExportMenu";
import type { RepoAnalysis } from "@/lib/types";

export default async function ProjectDetail({
  params,
}: {
  params: { id: string };
}) {
  const user = await requireUser();
  const project = await prisma.project.findFirst({
    where: { id: params.id, userId: user.id },
  });
  if (!project) notFound();

  // Normalize analyses saved before issues/health scoring existed.
  const analysis = project.analysis as unknown as RepoAnalysis;
  analysis.issues = analysis.issues ?? [];
  analysis.technologies = analysis.technologies ?? [];
  analysis.stats.healthScore = analysis.stats.healthScore ?? 0;
  analysis.stats.issueCounts =
    analysis.stats.issueCounts ?? { high: 0, medium: 0, low: 0 };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-edge px-5 py-2.5">
        <div className="flex items-center gap-2 text-sm">
          <Link href="/app/projects" className="text-muted hover:text-body">
            Projects
          </Link>
          <span className="text-faint">/</span>
          <span className="font-medium">
            {project.owner}/{project.name}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <a
            href={project.repoUrl}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-accent hover:underline"
          >
            View on GitHub ↗
          </a>
          <ExportMenu analysis={analysis} />
        </div>
      </div>
      <div className="min-h-0 flex-1">
        <ProjectView analysis={analysis} />
      </div>
    </div>
  );
}

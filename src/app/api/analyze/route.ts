import { NextRequest, NextResponse } from "next/server";
import { analyzeRepo } from "@/lib/analysis/analyze";
import { getCurrentUser } from "@/lib/auth/user";
import { checkAndRecord } from "@/lib/usage";
import { planConfig } from "@/lib/plans";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const gate = await checkAndRecord(user.id, user.plan, "ANALYZE");
  if (!gate.ok) {
    return NextResponse.json(
      {
        error: `You've used all ${gate.limit} analyses on the ${planConfig(
          user.plan
        ).name} plan this month. Upgrade for more.`,
        code: "LIMIT_REACHED",
      },
      { status: 402 }
    );
  }

  let url: string;
  try {
    const body = (await req.json()) as { url?: string };
    url = (body.url ?? "").trim();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (!url) {
    return NextResponse.json(
      { error: "A repository URL is required." },
      { status: 400 }
    );
  }

  try {
    const analysis = await analyzeRepo(url);

    const avgRisk =
      analysis.files.reduce((s, f) => s + f.risk, 0) /
      Math.max(analysis.files.length, 1);

    const project = await prisma.project.create({
      data: {
        userId: user.id,
        owner: analysis.repo.owner,
        name: analysis.repo.name,
        repoUrl: analysis.repo.url,
        fileCount: analysis.repo.fileCount,
        totalLoc: analysis.stats.totalLoc,
        edgeCount: analysis.edges.length,
        avgRisk,
        healthScore: analysis.stats.healthScore,
        issueCount: analysis.issues.length,
        languages: analysis.stats.languages,
        analysis: analysis as object,
      },
    });

    return NextResponse.json({ analysis, projectId: project.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Analysis failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

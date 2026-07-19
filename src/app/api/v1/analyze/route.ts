// Public REST API: analyze a repository using an API key. This is the
// programmatic product surface (documented on the API Keys page).
//
//   curl -X POST https://<host>/api/v1/analyze \
//     -H "Authorization: Bearer rvk_..." \
//     -H "Content-Type: application/json" \
//     -d '{"url":"https://github.com/owner/repo"}'

import { NextRequest, NextResponse } from "next/server";
import { analyzeRepo } from "@/lib/analysis/analyze";
import { userForApiKey } from "@/lib/auth/apikey";
import { checkAndRecord } from "@/lib/usage";
import { planConfig } from "@/lib/plans";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const maxDuration = 60;

function bearer(req: NextRequest): string | null {
  const h = req.headers.get("authorization") ?? "";
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : null;
}

export async function POST(req: NextRequest) {
  const key = bearer(req);
  if (!key) {
    return NextResponse.json(
      { error: "Missing API key. Send 'Authorization: Bearer <key>'." },
      { status: 401 }
    );
  }

  const user = await userForApiKey(key);
  if (!user) {
    return NextResponse.json({ error: "Invalid API key." }, { status: 401 });
  }

  // Burst rate limit: max 10 analyses per rolling minute per account.
  const recentCount = await prisma.usageEvent.count({
    where: {
      userId: user.id,
      kind: "ANALYZE",
      createdAt: { gte: new Date(Date.now() - 60_000) },
    },
  });
  if (recentCount >= 10) {
    return NextResponse.json(
      { error: "Rate limit exceeded: 10 analyses per minute." },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }

  const gate = await checkAndRecord(user.id, user.plan, "ANALYZE");
  if (!gate.ok) {
    return NextResponse.json(
      { error: `Monthly analysis limit reached on the ${planConfig(user.plan).name} plan.` },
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
    return NextResponse.json({ error: "A repository URL is required." }, { status: 400 });
  }

  try {
    const analysis = await analyzeRepo(url);
    // Return metrics-only by default (omit heavy chunk contents).
    return NextResponse.json({
      repo: analysis.repo,
      summary: analysis.summary,
      stats: analysis.stats,
      files: analysis.files,
      edges: analysis.edges,
      issues: analysis.issues,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Analysis failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

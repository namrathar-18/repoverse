import { NextRequest, NextResponse } from "next/server";
import { analyzeRepo } from "@/lib/analysis/analyze";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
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
    return NextResponse.json(analysis);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Analysis failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

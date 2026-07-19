import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/user";
import { checkAndRecord } from "@/lib/usage";
import { planConfig } from "@/lib/plans";
import {
  advisorConfigured,
  generateSuggestions,
  type AdvisorInput,
} from "@/lib/agent/advisor";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  if (!advisorConfigured()) {
    return NextResponse.json(
      { error: "The AI advisor is not configured (missing LLM key)." },
      { status: 503 }
    );
  }

  // Counts against the copilot quota.
  const gate = await checkAndRecord(user.id, user.plan, "CHAT");
  if (!gate.ok) {
    return NextResponse.json(
      {
        error: `You've reached your ${planConfig(user.plan).name} plan's monthly AI limit.`,
        code: "LIMIT_REACHED",
      },
      { status: 402 }
    );
  }

  let input: AdvisorInput;
  try {
    input = (await req.json()) as AdvisorInput;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (!input?.repoName || !Array.isArray(input.knownPaths)) {
    return NextResponse.json({ error: "Repository context is required." }, { status: 400 });
  }

  try {
    const result = await generateSuggestions(input);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Could not generate suggestions right now." },
      { status: 500 }
    );
  }
}

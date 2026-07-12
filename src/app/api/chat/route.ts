import { NextRequest, NextResponse } from "next/server";
import {
  askCopilot,
  copilotConfigured,
  type CopilotContext,
} from "@/lib/agent/copilot";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  if (!copilotConfigured()) {
    return NextResponse.json(
      {
        error:
          "The copilot is not configured. Set GROQ_API_KEY or GEMINI_API_KEY in the environment.",
      },
      { status: 503 }
    );
  }

  let payload: { question?: string; context?: CopilotContext };
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const question = (payload.question ?? "").trim();
  const context = payload.context;
  if (!question || !context) {
    return NextResponse.json(
      { error: "A question and repository context are required." },
      { status: 400 }
    );
  }

  try {
    const result = await askCopilot(context, question);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error && err.message === "LLM_NOT_CONFIGURED"
        ? "The copilot is not configured."
        : "The copilot could not answer right now.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

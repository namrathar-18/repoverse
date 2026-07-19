import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { activeProvider } from "@/lib/llm/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Liveness/readiness probe for monitors and uptime checks.
export async function GET() {
  let db = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    db = true;
  } catch {
    db = false;
  }
  const ok = db;
  return NextResponse.json(
    {
      ok,
      db,
      llm: activeProvider(),
      time: new Date().toISOString(),
    },
    { status: ok ? 200 : 503 }
  );
}

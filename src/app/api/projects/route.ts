import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/user";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

// List the current user's saved projects (without the heavy analysis blob).
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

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
      languages: true,
      createdAt: true,
    },
  });
  return NextResponse.json({ projects });
}

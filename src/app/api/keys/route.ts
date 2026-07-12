import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/user";
import { prisma } from "@/lib/db";
import { generateApiKey } from "@/lib/auth/apikey";
import { planConfig } from "@/lib/plans";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const keys = await prisma.apiKey.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, prefix: true, lastUsedAt: true, createdAt: true },
  });
  return NextResponse.json({ keys });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const limit = planConfig(user.plan).apiKeys;
  const count = await prisma.apiKey.count({ where: { userId: user.id } });
  if (count >= limit) {
    return NextResponse.json(
      { error: `Your plan allows ${limit} API key(s). Upgrade for more.` },
      { status: 402 }
    );
  }

  let name = "Default key";
  try {
    const body = (await req.json()) as { name?: string };
    if (body.name?.trim()) name = body.name.trim().slice(0, 40);
  } catch {
    /* use default */
  }

  const { key, prefix, hash } = generateApiKey();
  const record = await prisma.apiKey.create({
    data: { userId: user.id, name, prefix, hash },
  });

  // The plaintext key is returned exactly once.
  return NextResponse.json(
    { id: record.id, name: record.name, key, prefix },
    { status: 201 }
  );
}

// Plan-based usage metering. Counts events in the current calendar month and
// enforces per-plan limits.

import { prisma } from "@/lib/db";
import { planConfig } from "@/lib/plans";
import type { Plan, UsageKind } from "@prisma/client";

function startOfMonth(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

export async function usageThisMonth(
  userId: string
): Promise<{ ANALYZE: number; CHAT: number }> {
  const events = await prisma.usageEvent.groupBy({
    by: ["kind"],
    where: { userId, createdAt: { gte: startOfMonth() } },
    _count: { _all: true },
  });
  const out = { ANALYZE: 0, CHAT: 0 };
  for (const e of events) out[e.kind] = e._count._all;
  return out;
}

export async function checkAndRecord(
  userId: string,
  plan: Plan,
  kind: UsageKind
): Promise<{ ok: boolean; used: number; limit: number }> {
  const cfg = planConfig(plan);
  const limit = kind === "ANALYZE" ? cfg.analysesPerMonth : cfg.chatsPerMonth;
  const used = (await usageThisMonth(userId))[kind];

  if (limit !== -1 && used >= limit) {
    return { ok: false, used, limit };
  }
  await prisma.usageEvent.create({ data: { userId, kind } });
  return { ok: true, used: used + 1, limit };
}

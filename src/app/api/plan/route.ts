import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/user";
import { prisma } from "@/lib/db";
import type { Plan } from "@prisma/client";

export const runtime = "nodejs";

// Plan activation. Self-serve for FREE/PRO; ENTERPRISE is sales-assisted.
//
// NOTE: In production this endpoint is called by the payment webhook
// (Stripe/Razorpay) after a successful checkout. Until a gateway is wired,
// it activates the plan directly so plan-gating is fully testable.
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  let plan: Plan;
  try {
    plan = ((await req.json()) as { plan?: Plan }).plan as Plan;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (plan !== "FREE" && plan !== "PRO") {
    return NextResponse.json(
      { error: "Enterprise plans are activated by our sales team." },
      { status: 400 }
    );
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { plan },
  });

  return NextResponse.json({ plan: updated.plan });
}

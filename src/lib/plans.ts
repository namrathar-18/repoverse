// Subscription plans and their limits. Central source of truth for gating and
// the pricing page.

import type { Plan } from "@prisma/client";

export interface PlanConfig {
  id: Plan;
  name: string;
  priceMonthly: number | "custom";
  tagline: string;
  analysesPerMonth: number; // -1 = unlimited
  chatsPerMonth: number; // -1 = unlimited
  maxFilesPerRepo: number;
  apiKeys: number;
  features: string[];
  cta: string;
  highlight?: boolean;
}

export const PLANS: Record<Plan, PlanConfig> = {
  FREE: {
    id: "FREE",
    name: "Free",
    priceMonthly: 0,
    tagline: "Explore public repos and evaluate the platform.",
    analysesPerMonth: 10,
    chatsPerMonth: 50,
    maxFilesPerRepo: 400,
    apiKeys: 1,
    features: [
      "3D codebase city",
      "AI copilot (50 questions/mo)",
      "10 repo analyses / month",
      "Risk & churn heatmaps",
      "1 API key",
    ],
    cta: "Start free",
  },
  PRO: {
    id: "PRO",
    name: "Pro",
    priceMonthly: 29,
    tagline: "For engineers who live in unfamiliar codebases.",
    analysesPerMonth: 200,
    chatsPerMonth: 2000,
    maxFilesPerRepo: 1500,
    apiKeys: 10,
    features: [
      "Everything in Free",
      "200 analyses / month",
      "Unlimited-feel copilot (2,000 q/mo)",
      "Saved projects & history",
      "Insights dashboards",
      "Public REST API (10 keys)",
    ],
    cta: "Upgrade to Pro",
    highlight: true,
  },
  ENTERPRISE: {
    id: "ENTERPRISE",
    name: "Enterprise",
    priceMonthly: "custom",
    tagline: "Self-hosted, SSO, and unlimited scale for your org.",
    analysesPerMonth: -1,
    chatsPerMonth: -1,
    maxFilesPerRepo: 100000,
    apiKeys: 100,
    features: [
      "Everything in Pro",
      "Unlimited analyses & copilot",
      "SSO / SAML & audit logs",
      "Private & on-prem repositories",
      "Self-hosted deployment",
      "Priority support & SLA",
    ],
    cta: "Contact sales",
  },
};

export function planConfig(plan: Plan): PlanConfig {
  return PLANS[plan];
}

export const PLAN_LIST: PlanConfig[] = [PLANS.FREE, PLANS.PRO, PLANS.ENTERPRISE];

// Subscription plans and their limits. Central source of truth for gating,
// the pricing page, and the settings feature matrix.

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
    tagline: "Everything a developer needs to understand a codebase.",
    analysesPerMonth: 10,
    chatsPerMonth: 50,
    maxFilesPerRepo: 400,
    apiKeys: 1,
    features: [
      "3D codebase city with risk & churn heatmaps",
      "AI copilot + 6 specialist agents (50 q/mo)",
      "In-depth static analysis & issue detection",
      "AI risk-reduction suggestions on every report",
      "Downloadable reports (Markdown · CSV · JSON)",
      "10 repo analyses / month · 1 API key",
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
      "Everything in Free, plus:",
      "200 analyses / mo · copilot 2,000 q/mo",
      "Private repositories & GitHub token connect",
      "Scheduled re-analysis & health trend tracking",
      "PDF executive reports & shareable links",
      "PR risk-gating via the public REST API (10 keys)",
      "Priority AI models & faster analysis queue",
    ],
    cta: "Upgrade to Pro",
    highlight: true,
  },
  ENTERPRISE: {
    id: "ENTERPRISE",
    name: "Enterprise",
    priceMonthly: "custom",
    tagline: "Security, scale, and control for the whole org.",
    analysesPerMonth: -1,
    chatsPerMonth: -1,
    maxFilesPerRepo: 100000,
    apiKeys: 100,
    features: [
      "Everything in Pro, plus:",
      "Unlimited analyses, copilot & seats",
      "SSO / SAML & SCIM provisioning",
      "Role-based access control & audit logs",
      "Self-hosted / on-prem & VPC deployment",
      "Monorepo scale (100k+ files) & CI/CD integrations",
      "Dedicated support, SLA & security review",
    ],
    cta: "Contact sales",
  },
};

export function planConfig(plan: Plan): PlanConfig {
  return PLANS[plan];
}

export const PLAN_LIST: PlanConfig[] = [PLANS.FREE, PLANS.PRO, PLANS.ENTERPRISE];

// ── Feature comparison matrix (rendered in Settings & Pricing) ──────────────
export interface MatrixRow {
  label: string;
  free: string | boolean;
  pro: string | boolean;
  enterprise: string | boolean;
}

export const FEATURE_MATRIX: { group: string; rows: MatrixRow[] }[] = [
  {
    group: "Analysis",
    rows: [
      { label: "Repo analyses / month", free: "10", pro: "200", enterprise: "Unlimited" },
      { label: "Max files per repo", free: "400", pro: "1,500", enterprise: "100k+" },
      { label: "3D code city + heatmaps", free: true, pro: true, enterprise: true },
      { label: "Static analysis & issue detection", free: true, pro: true, enterprise: true },
      { label: "Health score & trend tracking", free: "Score", pro: "Score + trend", enterprise: "Score + trend" },
      { label: "Incremental re-analysis", free: false, pro: true, enterprise: true },
    ],
  },
  {
    group: "AI",
    rows: [
      { label: "Copilot questions / month", free: "50", pro: "2,000", enterprise: "Unlimited" },
      { label: "Specialist agents", free: "6", pro: "6", enterprise: "6 + custom" },
      { label: "AI risk-reduction suggestions", free: true, pro: true, enterprise: true },
      { label: "Priority AI models", free: false, pro: true, enterprise: true },
    ],
  },
  {
    group: "Reporting & API",
    rows: [
      { label: "Report exports", free: "MD · CSV · JSON", pro: "+ PDF", enterprise: "+ PDF" },
      { label: "Shareable report links", free: false, pro: true, enterprise: true },
      { label: "Public REST API keys", free: "1", pro: "10", enterprise: "100" },
      { label: "CI/CD PR risk-gating", free: false, pro: true, enterprise: true },
    ],
  },
  {
    group: "Collaboration & Security",
    rows: [
      { label: "Private repositories", free: false, pro: true, enterprise: true },
      { label: "Team seats", free: "1", pro: "5", enterprise: "Unlimited" },
      { label: "SSO / SAML & SCIM", free: false, pro: false, enterprise: true },
      { label: "RBAC & audit logs", free: false, pro: false, enterprise: true },
      { label: "Self-hosted / on-prem", free: false, pro: false, enterprise: true },
      { label: "Dedicated support & SLA", free: "Community", pro: "Priority", enterprise: "Dedicated + SLA" },
    ],
  },
];

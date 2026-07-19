"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Plan } from "@prisma/client";

export default function PlanManager({ current }: { current: Plan }) {
  const router = useRouter();
  const [loading, setLoading] = useState<Plan | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function change(plan: Plan) {
    setLoading(plan);
    setError(null);
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not change plan.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not change plan.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {current !== "PRO" && (
          <button
            onClick={() => change("PRO")}
            disabled={loading !== null}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
          >
            {loading === "PRO" ? "Activating…" : "Upgrade to Pro"}
          </button>
        )}
        {current === "PRO" && (
          <button
            onClick={() => change("FREE")}
            disabled={loading !== null}
            className="rounded-lg border border-hair px-4 py-2 text-sm font-semibold text-muted transition hover:bg-surface-2 disabled:opacity-50"
          >
            {loading === "FREE" ? "Switching…" : "Downgrade to Free"}
          </button>
        )}
        <a
          href="mailto:sales@repoverse.dev?subject=Enterprise%20plan"
          className="rounded-lg border border-hair px-4 py-2 text-sm font-semibold text-body transition hover:bg-surface-2"
        >
          Contact sales for Enterprise
        </a>
      </div>
      {error && <p className="mt-2 text-sm text-red-600 dark:text-red-300">{error}</p>}
      <p className="mt-2 text-xs text-faint">
        Pro activates instantly for evaluation. Production billing plugs into
        Stripe / Razorpay via the checkout webhook.
      </p>
    </div>
  );
}

export const dynamic = "force-dynamic";
import { Fragment } from "react";
import { requireUser } from "@/lib/auth/user";
import { planConfig, PLAN_LIST, FEATURE_MATRIX } from "@/lib/plans";
import PlanManager from "@/components/PlanManager";

export const metadata = { title: "Settings · RepoVerse" };

function Cell({ value }: { value: string | boolean }) {
  if (value === true)
    return <span className="text-emerald-500 dark:text-emerald-600 dark:text-emerald-400">✓</span>;
  if (value === false) return <span className="text-faint">—</span>;
  return <span className="text-body">{value}</span>;
}

export default async function SettingsPage() {
  const user = await requireUser();
  const cfg = planConfig(user.plan);

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <h1 className="text-2xl font-bold">Settings</h1>

      <section className="mt-6 rounded-xl border border-hair bg-surface/60 p-6">
        <h2 className="font-semibold">Profile</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Name</dt>
            <dd>{user.name || "—"}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Member since</dt>
            <dd>{new Date(user.createdAt).toLocaleDateString()}</dd>
          </div>
        </dl>
      </section>

      <section className="mt-6 rounded-xl border border-hair bg-surface/60 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold">Current plan</h2>
            <p className="text-sm text-muted">{cfg.tagline}</p>
          </div>
          <span className="rounded-full bg-accent/15 px-3 py-1 text-sm font-semibold text-accent">
            {cfg.name}
          </span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          {[
            { v: cfg.analysesPerMonth, l: "analyses / mo" },
            { v: cfg.chatsPerMonth, l: "copilot q / mo" },
            { v: cfg.maxFilesPerRepo, l: "max files" },
            { v: cfg.apiKeys, l: "API keys" },
          ].map((m) => (
            <div key={m.l} className="rounded-lg bg-surface-2 p-3">
              <div className="text-lg font-bold">
                {m.v === -1 ? "∞" : m.v.toLocaleString()}
              </div>
              <div className="text-xs text-faint">{m.l}</div>
            </div>
          ))}
        </div>
        <div className="mt-5">
          <PlanManager current={user.plan} />
        </div>
      </section>

      {/* Feature comparison matrix */}
      <section className="mt-6 rounded-xl border border-hair bg-surface/60 p-6">
        <h2 className="font-semibold">What&apos;s included in each plan</h2>
        <p className="text-sm text-muted">
          Everything you unlock as you grow — Free is generous, Pro adds power,
          Enterprise adds control.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-hair text-left">
                <th className="py-2 pr-4 font-medium text-muted">Feature</th>
                {PLAN_LIST.map((p) => (
                  <th
                    key={p.id}
                    className={`px-3 py-2 text-center font-semibold ${
                      p.id === user.plan ? "text-accent" : "text-body"
                    }`}
                  >
                    {p.name}
                    <div className="text-[10px] font-normal text-faint">
                      {p.priceMonthly === "custom"
                        ? "Custom"
                        : p.priceMonthly === 0
                        ? "Free"
                        : `$${p.priceMonthly}/mo`}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FEATURE_MATRIX.map((section) => (
                <Fragment key={section.group}>
                  <tr>
                    <td
                      colSpan={4}
                      className="pt-4 pb-1 text-[11px] font-semibold uppercase tracking-wider text-faint"
                    >
                      {section.group}
                    </td>
                  </tr>
                  {section.rows.map((row) => (
                    <tr key={row.label} className="border-b border-hair/60">
                      <td className="py-2 pr-4 text-body">{row.label}</td>
                      <td className="px-3 py-2 text-center">
                        <Cell value={row.free} />
                      </td>
                      <td className="px-3 py-2 text-center">
                        <Cell value={row.pro} />
                      </td>
                      <td className="px-3 py-2 text-center">
                        <Cell value={row.enterprise} />
                      </td>
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

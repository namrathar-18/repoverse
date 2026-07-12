import Link from "next/link";
import { requireUser } from "@/lib/auth/user";
import { planConfig, PLAN_LIST } from "@/lib/plans";

export const metadata = { title: "Settings · RepoVerse" };

export default async function SettingsPage() {
  const user = await requireUser();
  const cfg = planConfig(user.plan);

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <h1 className="text-2xl font-bold">Settings</h1>

      <section className="mt-6 rounded-xl border border-edge bg-panel/40 p-6">
        <h2 className="font-semibold">Profile</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-400">Name</dt>
            <dd>{user.name || "—"}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-400">Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-400">Member since</dt>
            <dd>{new Date(user.createdAt).toLocaleDateString()}</dd>
          </div>
        </dl>
      </section>

      <section className="mt-6 rounded-xl border border-edge bg-panel/40 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold">Current plan</h2>
            <p className="text-sm text-slate-400">{cfg.tagline}</p>
          </div>
          <span className="rounded-full bg-accent/15 px-3 py-1 text-sm font-semibold text-accent">
            {cfg.name}
          </span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div className="rounded-lg bg-black/30 p-3">
            <div className="text-lg font-bold">
              {cfg.analysesPerMonth === -1 ? "∞" : cfg.analysesPerMonth}
            </div>
            <div className="text-xs text-slate-500">analyses / mo</div>
          </div>
          <div className="rounded-lg bg-black/30 p-3">
            <div className="text-lg font-bold">
              {cfg.chatsPerMonth === -1 ? "∞" : cfg.chatsPerMonth}
            </div>
            <div className="text-xs text-slate-500">copilot q / mo</div>
          </div>
          <div className="rounded-lg bg-black/30 p-3">
            <div className="text-lg font-bold">
              {cfg.maxFilesPerRepo.toLocaleString()}
            </div>
            <div className="text-xs text-slate-500">max files</div>
          </div>
          <div className="rounded-lg bg-black/30 p-3">
            <div className="text-lg font-bold">{cfg.apiKeys}</div>
            <div className="text-xs text-slate-500">API keys</div>
          </div>
        </div>
        {user.plan !== "ENTERPRISE" && (
          <Link
            href="/pricing"
            className="mt-4 inline-block rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-black"
          >
            Upgrade plan
          </Link>
        )}
      </section>

      <section className="mt-6 rounded-xl border border-edge bg-panel/40 p-6">
        <h2 className="font-semibold">Compare plans</h2>
        <div className="mt-3 space-y-2 text-sm">
          {PLAN_LIST.map((p) => (
            <div
              key={p.id}
              className={`flex items-center justify-between rounded-lg px-3 py-2 ${
                p.id === user.plan ? "bg-accent/10" : "bg-black/20"
              }`}
            >
              <span>{p.name}</span>
              <span className="text-slate-400">
                {p.priceMonthly === "custom"
                  ? "Custom"
                  : p.priceMonthly === 0
                  ? "Free"
                  : `$${p.priceMonthly}/mo`}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

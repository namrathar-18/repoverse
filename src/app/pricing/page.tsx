import Link from "next/link";
import { PLAN_LIST } from "@/lib/plans";

export const metadata = { title: "Pricing · RepoVerse" };

function priceLabel(p: (typeof PLAN_LIST)[number]) {
  if (p.priceMonthly === "custom") return "Custom";
  if (p.priceMonthly === 0) return "$0";
  return `$${p.priceMonthly}`;
}

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-ink text-slate-100">
      <header className="border-b border-edge/60">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span>🏙️</span> RepoVerse
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <Link href="/login" className="text-slate-300 hover:text-white">Sign in</Link>
            <Link href="/signup" className="rounded-lg bg-accent px-3 py-1.5 font-semibold text-black">
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-20">
        <h1 className="text-center text-4xl font-bold tracking-tight">
          Simple, transparent pricing
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-slate-400">
          Start free. Upgrade when your team is ready. Enterprise ships with SSO,
          self-hosting and unlimited scale.
        </p>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {PLAN_LIST.map((p) => (
            <div
              key={p.id}
              className={`flex flex-col rounded-2xl border p-6 ${
                p.highlight
                  ? "border-accent bg-accent/5 shadow-[0_0_40px_-15px_rgba(56,189,248,0.6)]"
                  : "border-edge bg-panel/40"
              }`}
            >
              {p.highlight && (
                <span className="w-fit rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase text-black">
                  Most popular
                </span>
              )}
              <h2 className="mt-2 text-lg font-semibold">{p.name}</h2>
              <div className="mt-2 text-4xl font-bold">
                {priceLabel(p)}
                {typeof p.priceMonthly === "number" && p.priceMonthly > 0 && (
                  <span className="text-base font-normal text-slate-400">/mo</span>
                )}
              </div>
              <p className="mt-2 text-sm text-slate-400">{p.tagline}</p>
              <ul className="mt-5 flex-1 space-y-2 text-sm text-slate-300">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <span className="text-accent">✓</span> {f}
                  </li>
                ))}
              </ul>
              <Link
                href={p.id === "ENTERPRISE" ? "mailto:sales@repoverse.dev" : "/signup"}
                className={`mt-6 block rounded-lg px-4 py-2 text-center text-sm font-semibold ${
                  p.highlight
                    ? "bg-accent text-black hover:brightness-110"
                    : "border border-edge text-slate-200 hover:bg-white/5"
                }`}
              >
                {p.cta}
              </Link>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

import Link from "next/link";
import { PLAN_LIST } from "@/lib/plans";

const FEATURES = [
  {
    icon: "🏙️",
    title: "3D codebase city",
    body: "Every file is a building — height is complexity, heat is churn, red is risk. Understand an unfamiliar repo's shape in seconds, not days.",
  },
  {
    icon: "🤖",
    title: "AI copilot that read the code",
    body: "Ask architecture questions and get answers grounded in real code with cited file paths. It cannot invent files — every claim is verified.",
  },
  {
    icon: "🔥",
    title: "Risk & churn intelligence",
    body: "A transparent risk score blends churn, complexity, coupling and authorship to surface the code most dangerous to touch before a release.",
  },
  {
    icon: "🕸️",
    title: "Dependency mapping",
    body: "Click any building to light up its imports and dependents across the city. See how change ripples through the system.",
  },
  {
    icon: "📊",
    title: "Insights dashboards",
    body: "Language breakdowns, risk leaderboards and repository health — saved per project so your team builds shared spatial memory.",
  },
  {
    icon: "🔌",
    title: "Public REST API",
    body: "Automate analysis in CI. Score every pull request, gate merges on risk, and pipe metrics into your own tooling with API keys.",
  },
];

const STEPS = [
  ["Paste a repo", "Drop in any public GitHub URL. We analyze it in seconds — no cloning, no setup."],
  ["Explore the city", "Walk the 3D map, click buildings, trace dependencies, spot the risky districts."],
  ["Ask the copilot", "“Where's the riskiest code before release?” It answers and lights up the buildings."],
];

function priceLabel(p: (typeof PLAN_LIST)[number]) {
  if (p.priceMonthly === "custom") return "Custom";
  if (p.priceMonthly === 0) return "$0";
  return `$${p.priceMonthly}`;
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-ink text-slate-100">
      {/* nav */}
      <header className="sticky top-0 z-30 border-b border-edge/60 bg-ink/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span className="text-lg">🏙️</span> RepoVerse
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-slate-400 md:flex">
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#how" className="hover:text-white">How it works</a>
            <Link href="/pricing" className="hover:text-white">Pricing</Link>
          </nav>
          <div className="flex items-center gap-3 text-sm">
            <Link href="/login" className="text-slate-300 hover:text-white">Sign in</Link>
            <Link
              href="/signup"
              className="rounded-lg bg-accent px-3 py-1.5 font-semibold text-black hover:brightness-110"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* hero */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(600px 300px at 70% -10%, rgba(56,189,248,0.18), transparent), radial-gradient(500px 300px at 10% 10%, rgba(167,139,250,0.14), transparent)",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-6 py-24 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-edge bg-black/30 px-3 py-1 text-xs text-slate-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Understand any codebase in minutes
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-bold leading-tight tracking-tight md:text-6xl">
            Your codebase as a{" "}
            <span className="bg-gradient-to-r from-accent to-violet-400 bg-clip-text text-transparent">
              living 3D city
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-slate-400">
            RepoVerse turns any repository into an explorable city and pairs it
            with an AI copilot that has actually read the code — so onboarding,
            reviews, and risk assessment take minutes, not weeks.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Link
              href="/signup"
              className="rounded-lg bg-accent px-5 py-2.5 font-semibold text-black hover:brightness-110"
            >
              Start free
            </Link>
            <Link
              href="/login"
              className="rounded-lg border border-edge px-5 py-2.5 font-semibold text-slate-200 hover:bg-white/5"
            >
              Live demo
            </Link>
          </div>
          <p className="mt-4 text-xs text-slate-500">
            No credit card required · 10 free analyses / month
          </p>
        </div>
      </section>

      {/* features */}
      <section id="features" className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-center text-3xl font-bold tracking-tight">
          One platform, the whole picture
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-slate-400">
          From a bird's-eye 3D view down to the riskiest single function,
          RepoVerse gives every engineer instant context.
        </p>
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-edge bg-panel/40 p-6 transition hover:border-accent/40"
            >
              <div className="text-2xl">{f.icon}</div>
              <h3 className="mt-3 font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-slate-400">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* how */}
      <section id="how" className="border-y border-edge/60 bg-panel/20">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="text-center text-3xl font-bold tracking-tight">
            From URL to insight in three steps
          </h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {STEPS.map(([title, body], i) => (
              <div key={title} className="relative rounded-2xl border border-edge bg-black/30 p-6">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent font-bold text-black">
                  {i + 1}
                </div>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-slate-400">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* pricing preview */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-center text-3xl font-bold tracking-tight">
          Pricing that scales with your team
        </h2>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {PLAN_LIST.map((p) => (
            <div
              key={p.id}
              className={`rounded-2xl border p-6 ${
                p.highlight
                  ? "border-accent bg-accent/5 shadow-[0_0_40px_-15px_rgba(56,189,248,0.6)]"
                  : "border-edge bg-panel/40"
              }`}
            >
              {p.highlight && (
                <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase text-black">
                  Most popular
                </span>
              )}
              <h3 className="mt-2 text-lg font-semibold">{p.name}</h3>
              <div className="mt-2 text-3xl font-bold">
                {priceLabel(p)}
                {typeof p.priceMonthly === "number" && p.priceMonthly > 0 && (
                  <span className="text-sm font-normal text-slate-400">/mo</span>
                )}
              </div>
              <p className="mt-2 text-sm text-slate-400">{p.tagline}</p>
              <ul className="mt-4 space-y-2 text-sm text-slate-300">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <span className="text-accent">✓</span> {f}
                  </li>
                ))}
              </ul>
              <Link
                href="/signup"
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
      </section>

      {/* cta */}
      <section className="mx-auto max-w-4xl px-6 pb-24">
        <div className="rounded-3xl border border-accent/30 bg-gradient-to-br from-accent/10 to-violet-500/5 p-10 text-center">
          <h2 className="text-3xl font-bold tracking-tight">
            Stop reading code file by file
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-400">
            Give your team a shared map of every codebase they touch.
          </p>
          <Link
            href="/signup"
            className="mt-6 inline-block rounded-lg bg-accent px-6 py-3 font-semibold text-black hover:brightness-110"
          >
            Build your first city — free
          </Link>
        </div>
      </section>

      <footer className="border-t border-edge/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-8 text-sm text-slate-500 md:flex-row">
          <span>© {new Date().getFullYear()} RepoVerse</span>
          <div className="flex gap-6">
            <Link href="/pricing" className="hover:text-slate-300">Pricing</Link>
            <Link href="/login" className="hover:text-slate-300">Sign in</Link>
            <a
              href="https://github.com/namrathar-18"
              className="hover:text-slate-300"
            >
              Built by Namratha R
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

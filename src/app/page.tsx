import Link from "next/link";
import { PLAN_LIST } from "@/lib/plans";
import { Logo, LogoMark } from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";

// ── inline SVG feature icons (enterprise line-icon set) ─────────────────────
const I = {
  city: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18M5 21V7l6-4v18M19 21V11l-8-4M9 9v.01M9 12v.01M9 15v.01"/></svg>
  ),
  ai: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="6" width="16" height="12" rx="2"/><path d="M9 10v4M15 10v4M12 3v3M8 21h8"/></svg>
  ),
  shield: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3zM9.5 12l1.8 1.8L15 10"/></svg>
  ),
  graph: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="7" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M8 7l8 .5M7 8l4 8M16 9l-3 7"/></svg>
  ),
  chart: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-7"/></svg>
  ),
  plug: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0V8zM12 17v4"/></svg>
  ),
};

const FEATURES = [
  { icon: I.city, title: "3D codebase city", body: "Every file is a building — height is complexity, heat is churn, red is risk. Understand an unfamiliar repo's shape in seconds." },
  { icon: I.ai, title: "AI copilot that read the code", body: "Ask architecture questions and get answers grounded in real code with cited file paths. It cannot invent files — every claim is verified." },
  { icon: I.shield, title: "Security & risk intelligence", body: "Detect committed secrets, injection risks, and a transparent risk score that surfaces the code most dangerous to touch before a release." },
  { icon: I.graph, title: "Dependency mapping", body: "Click any building to light up its imports and dependents across the city — and catch circular dependencies automatically." },
  { icon: I.chart, title: "Insights & health scores", body: "Language breakdowns, risk leaderboards, and a 0–100 health score per repo, tracked over time across your whole portfolio." },
  { icon: I.plug, title: "Public REST API & CI", body: "Automate analysis in CI, gate merges on risk, and pipe metrics into your own tooling with rate-limited API keys." },
];

const AGENTS = [
  ["🏛️", "Architect", "Modules, boundaries & patterns"],
  ["🛡️", "Security", "Vulnerabilities & secrets"],
  ["⚡", "Performance", "Bottlenecks & hot paths"],
  ["🧹", "Refactoring", "Debt reduction & clean code"],
  ["📚", "Docs", "Generate documentation"],
  ["🤖", "Copilot", "General codebase Q&A"],
];

const STATS = [
  ["50+", "languages & file types detected"],
  ["6", "specialist AI agents"],
  ["<90s", "to analyze a 300-file repo"],
  ["0", "hallucinated file citations"],
];

const STACK = ["GitHub", "TypeScript", "Python", "Go", "Rust", "Java", "Docker", "Next.js", "React", "GraphQL"];

const FAQ = [
  ["Do you store my source code?", "No. Repositories are fetched in-memory, analyzed, and discarded — only derived metrics and the city layout are saved to your workspace."],
  ["Which repositories are supported?", "Any public GitHub repository today. Private repositories and GitLab/Bitbucket/Azure connect on Pro and Enterprise."],
  ["How does the copilot avoid hallucinating?", "Every answer is grounded in retrieved code and static-analysis results, and each cited path is validated against the real file graph before it's shown."],
  ["Can I self-host?", "Yes — Enterprise ships with self-hosted / on-prem and VPC deployment, SSO/SAML, RBAC, and audit logs."],
];

function priceLabel(p: (typeof PLAN_LIST)[number]) {
  if (p.priceMonthly === "custom") return "Custom";
  if (p.priceMonthly === 0) return "$0";
  return `$${p.priceMonthly}`;
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-canvas text-body">
      {/* nav */}
      <header className="sticky top-0 z-30 border-b border-hair/60 bg-canvas/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <Logo />
          <nav className="hidden items-center gap-7 text-sm text-muted md:flex">
            <a href="#features" className="hover:text-body">Features</a>
            <a href="#agents" className="hover:text-body">AI Agents</a>
            <a href="#enterprise" className="hover:text-body">Enterprise</a>
            <Link href="/pricing" className="hover:text-body">Pricing</Link>
          </nav>
          <div className="flex items-center gap-3 text-sm">
            <ThemeToggle />
            <Link href="/login" className="hidden text-body hover:text-accent sm:inline">Sign in</Link>
            <Link href="/signup" className="rounded-lg bg-accent px-3.5 py-1.5 font-semibold text-black hover:brightness-110">
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* hero */}
      <section className="relative overflow-hidden">
        <div className="aurora pointer-events-none absolute inset-0" />
        <div className="grid-bg pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-6 pt-20 pb-10 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-hair bg-surface/60 px-3 py-1 text-xs text-muted">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> The developer intelligence platform
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight md:text-6xl">
            Understand any codebase as a{" "}
            <span className="bg-gradient-to-r from-accent to-violet bg-clip-text text-transparent">living 3D city</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-muted">
            RepoVerse analyzes any repository, renders it in 3D, and pairs it with
            a multi-agent AI that has actually read the code — so onboarding,
            reviews, and risk assessment take minutes, not weeks.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup" className="rounded-lg bg-accent px-5 py-2.5 font-semibold text-black shadow-glow hover:brightness-110">
              Start free
            </Link>
            <Link href="/login" className="rounded-lg border border-hair px-5 py-2.5 font-semibold text-body hover:bg-surface-2">
              Live demo
            </Link>
          </div>
          <p className="mt-4 text-xs text-faint">No credit card required · 10 free analyses / month</p>

          {/* product preview mock */}
          <div className="relative mx-auto mt-14 max-w-4xl">
            <div className="overflow-hidden rounded-2xl border border-hair bg-surface/70 shadow-2xl">
              <div className="flex items-center gap-1.5 border-b border-hair px-4 py-2.5">
                <span className="h-3 w-3 rounded-full bg-red-400/70" />
                <span className="h-3 w-3 rounded-full bg-amber-400/70" />
                <span className="h-3 w-3 rounded-full bg-emerald-400/70" />
                <span className="ml-3 text-xs text-faint">repoverse.app / explorer</span>
              </div>
              <div className="grid grid-cols-3">
                <div className="col-span-2 relative flex h-64 items-end justify-center gap-2 overflow-hidden bg-gradient-to-b from-transparent to-accent/5 p-6">
                  {[40, 90, 60, 130, 75, 50, 110, 85, 45, 100].map((h, i) => (
                    <div
                      key={i}
                      className="w-6 rounded-t"
                      style={{
                        height: h,
                        background:
                          i % 4 === 0
                            ? "linear-gradient(180deg,#ef4444,#f59e0b)"
                            : "linear-gradient(180deg,rgb(var(--accent)),rgb(var(--accent)/0.4))",
                      }}
                    />
                  ))}
                  <div className="absolute left-4 top-4 rounded-lg border border-hair bg-canvas/70 px-3 py-1.5 text-left text-[10px] text-muted backdrop-blur">
                    <div className="font-semibold text-body">auth/session.ts</div>
                    risk 0.94 · 42 commits
                  </div>
                </div>
                <div className="border-l border-hair p-4 text-left">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-accent">Copilot</div>
                  <div className="mt-2 rounded-lg bg-accent/10 px-2.5 py-2 text-[11px] text-body">Where's the riskiest code before release?</div>
                  <div className="mt-2 rounded-lg bg-surface-2 px-2.5 py-2 text-[11px] text-muted">
                    The riskiest file is <code className="text-accent">auth/session.ts</code> — high churn and complexity…
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <span className="rounded-full border border-accent/40 bg-accent/10 px-1.5 py-0.5 text-[9px] text-accent">session.ts</span>
                    <span className="rounded-full border border-accent/40 bg-accent/10 px-1.5 py-0.5 text-[9px] text-accent">login.ts</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* stack strip */}
      <section className="border-y border-hair/60 bg-surface/30">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-6 py-8">
          <p className="text-xs uppercase tracking-widest text-faint">Analyzes the languages & tools your team already uses</p>
          <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-sm font-medium text-muted">
            {STACK.map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
        </div>
      </section>

      {/* stats band */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid gap-6 rounded-2xl border border-hair bg-surface/40 p-8 sm:grid-cols-2 lg:grid-cols-4">
          {STATS.map(([n, l]) => (
            <div key={l} className="text-center">
              <div className="text-3xl font-bold text-accent md:text-4xl">{n}</div>
              <div className="mt-1 text-sm text-muted">{l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* features */}
      <section id="features" className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-center text-3xl font-bold tracking-tight">One platform, the whole picture</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-muted">
          From a bird's-eye 3D view down to the riskiest single function, RepoVerse gives every engineer instant context.
        </p>
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="group rounded-2xl border border-hair bg-surface/40 p-6 transition hover:border-accent/40 hover:shadow-glow">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <span className="h-6 w-6">{f.icon}</span>
              </div>
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* agents */}
      <section id="agents" className="border-y border-hair/60 bg-surface/30">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <div className="text-center">
            <span className="text-xs font-semibold uppercase tracking-widest text-accent">Multi-agent AI</span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">An entire engineering team, powered by AI</h2>
            <p className="mx-auto mt-3 max-w-2xl text-muted">
              Not one chatbot — six specialists, each grounded in your code with cited, verifiable answers.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {AGENTS.map(([icon, name, desc]) => (
              <div key={name} className="flex items-start gap-3 rounded-xl border border-hair bg-canvas/40 p-5">
                <span className="text-2xl">{icon}</span>
                <div>
                  <div className="font-semibold">{name} Agent</div>
                  <div className="text-sm text-muted">{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* enterprise */}
      <section id="enterprise" className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-accent">Enterprise-ready</span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">Built for security-conscious teams</h2>
            <p className="mt-3 text-muted">
              Bring RepoVerse to your whole organization with the controls and
              deployment options security teams require.
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {[
                "SSO / SAML & SCIM provisioning",
                "Role-based access control & audit logs",
                "Self-hosted / on-prem & VPC deployment",
                "Private repositories & monorepo scale (100k+ files)",
                "Dedicated support, SLA & security review",
              ].map((x) => (
                <li key={x} className="flex items-center gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">✓</span>
                  {x}
                </li>
              ))}
            </ul>
            <Link href="/pricing" className="mt-7 inline-block rounded-lg border border-hair px-5 py-2.5 text-sm font-semibold hover:bg-surface-2">
              Talk to sales
            </Link>
          </div>
          <div className="rounded-2xl border border-hair bg-surface/40 p-8 text-center shadow-glow">
            <LogoMark size={64} className="mx-auto text-accent" />
            <p className="mt-4 text-sm text-muted">
              Every repository becomes a living digital twin — explainable,
              auditable, and shared across your team.
            </p>
          </div>
        </div>
      </section>

      {/* pricing */}
      <section className="border-t border-hair/60 bg-surface/30">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="text-center text-3xl font-bold tracking-tight">Pricing that scales with your team</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {PLAN_LIST.map((p) => (
              <div key={p.id} className={`flex flex-col rounded-2xl border p-6 ${p.highlight ? "border-accent bg-accent/5 shadow-glow" : "border-hair bg-canvas/40"}`}>
                {p.highlight && <span className="w-fit rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase text-black">Most popular</span>}
                <h3 className="mt-2 text-lg font-semibold">{p.name}</h3>
                <div className="mt-2 text-3xl font-bold">
                  {priceLabel(p)}
                  {typeof p.priceMonthly === "number" && p.priceMonthly > 0 && <span className="text-sm font-normal text-muted">/mo</span>}
                </div>
                <p className="mt-2 text-sm text-muted">{p.tagline}</p>
                <ul className="mt-4 flex-1 space-y-2 text-sm">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2"><span className="text-accent">✓</span> {f}</li>
                  ))}
                </ul>
                <Link href="/signup" className={`mt-6 block rounded-lg px-4 py-2 text-center text-sm font-semibold ${p.highlight ? "bg-accent text-black hover:brightness-110" : "border border-hair hover:bg-surface-2"}`}>
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* faq */}
      <section className="mx-auto max-w-3xl px-6 py-16">
        <h2 className="text-center text-3xl font-bold tracking-tight">Frequently asked questions</h2>
        <div className="mt-10 space-y-3">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group rounded-xl border border-hair bg-surface/40 p-5">
              <summary className="flex cursor-pointer items-center justify-between font-medium marker:content-none">
                {q}
                <span className="text-muted transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* cta */}
      <section className="mx-auto max-w-4xl px-6 pb-20">
        <div className="rounded-3xl border border-accent/30 bg-gradient-to-br from-accent/10 to-violet/5 p-10 text-center">
          <h2 className="text-3xl font-bold tracking-tight">Stop reading code file by file</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted">Give your team a shared, intelligent map of every codebase they touch.</p>
          <Link href="/signup" className="mt-6 inline-block rounded-lg bg-accent px-6 py-3 font-semibold text-black shadow-glow hover:brightness-110">
            Build your first city — free
          </Link>
        </div>
      </section>

      {/* footer */}
      <footer className="border-t border-hair/60">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-sm text-muted">The developer intelligence platform that turns codebases into living 3D cities.</p>
          </div>
          <div>
            <h4 className="text-sm font-semibold">Product</h4>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li><a href="#features" className="hover:text-body">Features</a></li>
              <li><a href="#agents" className="hover:text-body">AI Agents</a></li>
              <li><Link href="/pricing" className="hover:text-body">Pricing</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold">Company</h4>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li><a href="#enterprise" className="hover:text-body">Enterprise</a></li>
              <li><Link href="/signup" className="hover:text-body">Get started</Link></li>
              <li><Link href="/login" className="hover:text-body">Sign in</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold">Built by</h4>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li><a href="https://github.com/namrathar-18" className="hover:text-body">Namratha R</a></li>
              <li><a href="https://namrathar-18.github.io/portfolio/" className="hover:text-body">Portfolio</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-hair/60 py-6 text-center text-xs text-faint">
          © {new Date().getFullYear()} RepoVerse. All rights reserved.
        </div>
      </footer>
    </div>
  );
}

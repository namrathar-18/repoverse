"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import type { Plan } from "@prisma/client";
import { LogoMark } from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";

const NAV = [
  { href: "/app", label: "Dashboard", icon: "▚" },
  { href: "/app/explorer", label: "Explorer", icon: "🏙" },
  { href: "/app/projects", label: "Projects", icon: "🗂" },
  { href: "/app/insights", label: "Insights", icon: "📊" },
  { href: "/app/keys", label: "API Keys", icon: "🔑" },
  { href: "/app/settings", label: "Settings", icon: "⚙" },
];

export default function AppShell({
  user,
  children,
}: {
  user: { name: string | null; email: string; plan: Plan };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const initials = (user.name || user.email)
    .split(/[\s@]/)[0]
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex h-screen bg-ink text-body">
      {/* sidebar */}
      <aside className="flex w-56 shrink-0 flex-col border-r border-edge bg-panel/40">
        <Link href="/app" className="flex items-center gap-2 border-b border-edge px-5 py-4 font-semibold">
          <span className="text-accent">
            <LogoMark size={22} />
          </span>{" "}
          RepoVerse
        </Link>
        <nav className="flex-1 space-y-1 p-3">
          {NAV.map((item) => {
            const active =
              item.href === "/app"
                ? pathname === "/app"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                  active
                    ? "bg-accent/15 text-accent"
                    : "text-muted hover:bg-surface-2 hover:text-body"
                }`}
              >
                <span className="w-5 text-center">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-edge p-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-surface-2 px-3 py-1 text-xs text-body">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            {user.plan} plan
          </span>
        </div>
      </aside>

      {/* main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-end gap-3 border-b border-edge px-5 py-2.5">
          <ThemeToggle />
          <div className="relative">
            <button
              onClick={() => setMenu((m) => !m)}
              className="flex items-center gap-2 rounded-lg px-2 py-1 text-sm hover:bg-surface-2"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-xs font-bold text-black">
                {initials}
              </span>
              <span className="hidden text-body md:inline">
                {user.name || user.email}
              </span>
            </button>
            {menu && (
              <div className="absolute right-0 top-11 z-40 w-48 rounded-lg border border-edge bg-panel p-1 shadow-xl">
                <div className="px-3 py-2 text-xs text-faint">{user.email}</div>
                <Link
                  href="/app/settings"
                  className="block rounded px-3 py-2 text-sm hover:bg-surface-2"
                  onClick={() => setMenu(false)}
                >
                  Settings
                </Link>
                <Link
                  href="/pricing"
                  className="block rounded px-3 py-2 text-sm hover:bg-surface-2"
                  onClick={() => setMenu(false)}
                >
                  Upgrade plan
                </Link>
                <button
                  onClick={logout}
                  className="block w-full rounded px-3 py-2 text-left text-sm text-red-600 dark:text-red-300 hover:bg-surface-2"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  );
}

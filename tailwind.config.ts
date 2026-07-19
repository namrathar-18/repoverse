import type { Config } from "tailwindcss";

const withAlpha = (v: string) => `rgb(var(${v}) / <alpha-value>)`;

const config: Config = {
  darkMode: ["selector", '[data-theme="dark"]'],
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // semantic tokens (theme-aware)
        canvas: withAlpha("--canvas"),
        surface: withAlpha("--surface"),
        "surface-2": withAlpha("--surface-2"),
        hair: withAlpha("--hair"),
        body: withAlpha("--body"),
        muted: withAlpha("--muted"),
        faint: withAlpha("--faint"),
        accent: withAlpha("--accent"),
        "accent-strong": withAlpha("--accent-strong"),
        violet: withAlpha("--violet"),
        risk: withAlpha("--risk"),
        // backwards-compatible aliases (older class names still used in places)
        ink: withAlpha("--canvas"),
        panel: withAlpha("--surface"),
        edge: withAlpha("--hair"),
      },
      fontFamily: {
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: {
        glow: "0 0 40px -12px rgb(var(--accent) / 0.55)",
      },
    },
  },
  plugins: [],
};

export default config;

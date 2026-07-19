import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RepoVerse — Your codebase as a living 3D city",
  description:
    "Paste any GitHub repo URL and explore it as a 3D city with an AI copilot that has actually read the code.",
};

// Runs before paint to set the theme with no flash of the wrong colour scheme.
const themeScript = `(function(){try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='dark';}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RepoVerse — Your codebase as a living 3D city",
  description:
    "Paste any GitHub repo URL and explore it as a 3D city with an AI copilot that has actually read the code.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

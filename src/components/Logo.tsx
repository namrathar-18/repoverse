import Link from "next/link";

// The RepoVerse brand mark: a stylized 3D code-city skyline with an AI node.
// Buildings inherit `currentColor` (set via text-accent), so the mark flips
// with the theme. The AI node uses the violet token for a two-tone accent.
export function LogoMark({
  size = 24,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden
    >
      {/* left tower */}
      <rect x="2.5" y="10" width="5" height="11.5" rx="1.2" fill="currentColor" fillOpacity="0.55" />
      {/* right tower */}
      <rect x="16.5" y="12.5" width="5" height="9" rx="1.2" fill="currentColor" fillOpacity="0.75" />
      {/* central tower */}
      <rect x="9" y="6" width="6" height="15.5" rx="1.4" fill="currentColor" />
      {/* windows on the central tower */}
      <rect x="10.6" y="9" width="1.3" height="1.3" rx="0.3" fill="rgb(var(--canvas))" fillOpacity="0.9" />
      <rect x="12.9" y="9" width="1.3" height="1.3" rx="0.3" fill="rgb(var(--canvas))" fillOpacity="0.9" />
      <rect x="10.6" y="12" width="1.3" height="1.3" rx="0.3" fill="rgb(var(--canvas))" fillOpacity="0.9" />
      <rect x="12.9" y="12" width="1.3" height="1.3" rx="0.3" fill="rgb(var(--canvas))" fillOpacity="0.9" />
      {/* AI node above the skyline */}
      <circle cx="12" cy="3" r="2" fill="rgb(var(--violet))" />
      <circle cx="12" cy="3" r="2" fill="none" stroke="rgb(var(--violet))" strokeOpacity="0.35" strokeWidth="2" />
    </svg>
  );
}

export function Logo({
  href = "/",
  size = 24,
  showText = true,
}: {
  href?: string;
  size?: number;
  showText?: boolean;
}) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 font-semibold tracking-tight">
      <span className="text-accent">
        <LogoMark size={size} />
      </span>
      {showText && <span className="text-body">RepoVerse</span>}
    </Link>
  );
}

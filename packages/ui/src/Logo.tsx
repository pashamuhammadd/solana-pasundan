import type { SVGProps } from "react";

/**
 * Placeholder recreation of the Solana Pasundan mark (Kujang blade + Solana
 * "S" bars) as an inline SVG, using the brand gradient tokens so it never
 * needs a shipped image asset.
 *
 * TODO(brand): swap this for the real vector logo once the source file
 * (.svg/.ai) is provided — see docs/BRAND.md. Keeping it as a component
 * (rather than a static /public asset) means that swap is a one-file change.
 */
export function Logo({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label="Solana Pasundan"
      {...props}
    >
      <defs>
        <linearGradient id="sp-logo-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00FFA3" />
          <stop offset="45%" stopColor="#00B6FF" />
          <stop offset="80%" stopColor="#9945FF" />
          <stop offset="100%" stopColor="#7A00FF" />
        </linearGradient>
      </defs>
      {/* Kujang-inspired blade */}
      <path
        d="M46 8 C30 22 22 42 26 66 C28 80 36 92 46 100 C42 90 40 80 44 72 C36 70 30 62 32 52 C34 40 42 30 52 24 Z"
        fill="url(#sp-logo-gradient)"
      />
      {/* Solana-style bars */}
      <g fill="url(#sp-logo-gradient)">
        <path d="M56 28 H100 L88 42 H44 Z" />
        <path d="M56 54 H100 L88 68 H44 Z" />
        <path d="M56 80 H100 L88 94 H44 Z" />
      </g>
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={className}>
      <span className="font-display tracking-wide">SOLANA</span>{" "}
      <span className="font-sans font-semibold tracking-widest bg-brand-gradient bg-clip-text text-transparent">
        PASUNDAN
      </span>
    </span>
  );
}

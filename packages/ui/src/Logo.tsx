import type { ImgHTMLAttributes } from "react";

/**
 * Real Solana Pasundan mark (Kujang blade + Solana bars).
 *
 * This renders a plain root-relative <img src="/logo.png">, so the actual
 * file needs to live in EACH app's public/ folder — copy the same PNG to:
 *   - apps/web/public/logo.png
 *   - apps/forum/public/logo.png
 * (same pattern already used for favicon.svg, which exists separately in
 * both apps' public/ folders). Until the file is added, this renders as a
 * broken image with the alt text as a fallback — harmless, just add the
 * file to make it show.
 */
export function Logo({ className, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/logo.png" alt="Solana Pasundan" className={className} {...props} />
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

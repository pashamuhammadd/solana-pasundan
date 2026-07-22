import { ImageResponse } from "next/og";

export const alt = "Solana Pasundan";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// `Record<"id" | "en", string>` (not `Record<string, string>`): with this
// project's `noUncheckedIndexedAccess` tsconfig flag, indexing a
// string-keyed Record always types as `T | undefined`, even for a literal
// key like `.id`. Keying on the exact locale union instead makes every
// access genuinely non-optional, as long as the index expression is cast
// to that union (see `locale as "id" | "en"` below).
const TAGLINE: Record<"id" | "en", string> = {
  id: "Komunitas Builder Solana untuk Pasundan & Indonesia",
  en: "The Solana Builder Community for Pasundan & Indonesia"
};

/**
 * Default social-share (OpenGraph/Twitter) image for the site, used by any
 * route under `[locale]/` that doesn't define its own `opengraph-image`
 * (Next.js falls back to the closest ancestor segment's image file).
 * Deliberately doesn't depend on the user's `logo.png` — that file may or
 * may not have been placed in `public/` yet — so this always renders.
 *
 * No `runtime = "edge"` here: the brand gradient + plain text below needs
 * no Node-only APIs, but also nothing edge-specific, so it just uses
 * whatever runtime the route defaults to.
 */
export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const tagline = TAGLINE[locale as "id" | "en"] ?? TAGLINE.id;

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0D0D0D",
          backgroundImage:
            "radial-gradient(circle at 25% 20%, rgba(0,255,163,0.35), transparent 45%), radial-gradient(circle at 80% 85%, rgba(122,0,255,0.45), transparent 50%)"
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", fontSize: 68, fontWeight: 800, letterSpacing: -1 }}>
          <span style={{ color: "#00FFA3" }}>SOLANA</span>
          <span style={{ color: "white", marginLeft: 22 }}>PASUNDAN</span>
        </div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 30, color: "rgba(255,255,255,0.72)" }}>
          {tagline}
        </div>
      </div>
    ),
    { ...size }
  );
}

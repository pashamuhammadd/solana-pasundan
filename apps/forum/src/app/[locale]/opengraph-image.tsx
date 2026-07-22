import { ImageResponse } from "next/og";

export const alt = "Forum Solana Pasundan";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// See apps/web's opengraph-image.tsx for why this is `Record<"id" | "en",
// string>` rather than `Record<string, string>` — this project's
// `noUncheckedIndexedAccess` flag would otherwise type every access
// (including `.id`) as possibly `undefined`.
const TAGLINE: Record<"id" | "en", string> = {
  id: "Diskusi Teknis & Kolaborasi Builder",
  en: "Technical Discussion & Builder Collaboration"
};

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
            "radial-gradient(circle at 25% 20%, rgba(0,182,255,0.35), transparent 45%), radial-gradient(circle at 80% 85%, rgba(0,255,163,0.35), transparent 50%)"
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", fontSize: 64, fontWeight: 800, letterSpacing: -1 }}>
          <span style={{ color: "#00FFA3" }}>SOLANA</span>
          <span style={{ color: "white", marginLeft: 20 }}>PASUNDAN</span>
        </div>
        <div style={{ display: "flex", marginTop: 16, fontSize: 30, color: "#00B6FF" }}>FORUM</div>
        <div style={{ display: "flex", marginTop: 20, fontSize: 26, color: "rgba(255,255,255,0.7)" }}>
          {tagline}
        </div>
      </div>
    ),
    { ...size }
  );
}

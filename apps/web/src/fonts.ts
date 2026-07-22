import { Poppins, Plus_Jakarta_Sans } from "next/font/google";

// Body / UI copy — matches the brand guide's PASUNDAN + tagline treatment.
export const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap"
});

// Stand-in for the custom "SOLANA" wordmark face until the real font file
// is supplied (see docs/BRAND.md). Swapped 2026-07-22 from Space Grotesk
// (too rigid/technical) to Plus Jakarta Sans — same modern weight, but
// rounder terminals that read as friendlier, matching the "ramah" (friendly)
// brand voice while staying clean enough for hero headlines and stat
// numbers.
export const displayFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap"
});

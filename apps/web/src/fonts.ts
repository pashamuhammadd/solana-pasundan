import { Poppins, Space_Grotesk } from "next/font/google";

// Body / UI copy — matches the brand guide's PASUNDAN + tagline treatment.
export const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap"
});

// Stand-in for the custom "futuristic/tech" SOLANA wordmark face until the
// real font file is supplied (see docs/BRAND.md). Space Grotesk was chosen
// for its geometric, technical character at a similar visual weight.
export const displayFont = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-display",
  display: "swap"
});

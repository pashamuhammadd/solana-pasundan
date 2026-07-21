/**
 * Shared Tailwind preset for all Solana Pasundan apps (web, forum).
 *
 * Brand tokens are lifted directly from the official brand guideline:
 *   - Logo: Kujang (Sundanese dagger) blade fused with the Solana mark.
 *   - Palette: teal -> blue -> purple -> violet gradient on near-black.
 *   - Typography: "SOLANA" wordmark uses a custom futuristic/tech face
 *     (not yet supplied as a web font — see docs/BRAND.md for the
 *     placeholder substitution used until the real font file arrives).
 *     "PASUNDAN" + tagline use Poppins (SemiBold / Medium, wide tracking).
 *
 * Dark mode is the default surface for the whole product (per brand +
 * product decision), so `darkMode: "class"` is set with `dark` applied
 * on <html> by default in each app's root layout.
 */

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: {
          teal: "#00FFA3",
          blue: "#00B6FF",
          purple: "#9945FF",
          violet: "#7A00FF"
        },
        ink: {
          DEFAULT: "#0D0D0D", // primary background (near-black)
          surface: "#1A1A1A", // card / elevated surface
          muted: "#2A2A2E" // borders, dividers
        }
      },
      backgroundImage: {
        "brand-gradient":
          "linear-gradient(135deg, #00FFA3 0%, #00B6FF 45%, #9945FF 80%, #7A00FF 100%)",
        "brand-gradient-radial":
          "radial-gradient(circle at 30% 20%, rgba(0,255,163,0.25), transparent 45%), radial-gradient(circle at 80% 80%, rgba(122,0,255,0.35), transparent 50%)"
      },
      fontFamily: {
        // Body / UI copy — matches the "PASUNDAN" + tagline treatment.
        sans: ["var(--font-poppins)", "system-ui", "sans-serif"],
        // Hero headlines, stat numbers, nav wordmark — stand-in for the
        // custom futuristic "SOLANA" face until the real font is supplied.
        display: ["var(--font-display)", "var(--font-poppins)", "system-ui", "sans-serif"]
      },
      boxShadow: {
        glow: "0 0 40px -8px rgba(0, 182, 255, 0.45)",
        "glow-purple": "0 0 40px -8px rgba(153, 69, 255, 0.45)"
      },
      borderRadius: {
        xl2: "1.25rem"
      }
    }
  },
  plugins: []
};

# Brand — Solana Pasundan

Source: the official brand guideline you shared (logo mark, palette,
typography, usage rules). This document is the translation of that
guideline into the tokens actually used in code
(`packages/config/tailwind/preset.js`).

## Logo

Concept: **Kujang** (traditional Sundanese blade — strength/identity of
Pasundan) fused with the **Solana mark** (the three bars) — "Kujang +
Solana + Pasundan identity = Solana Pasundan."

> **Status: placeholder in code.** The guideline was reviewed as an image
> in chat, not received as an actual `.svg`/`.ai`/`.png` file, so
> `packages/ui/src/Logo.tsx` is a hand-approximated SVG recreation (same
> gradient, same general silhouette) rather than the real vector mark.
> **Send the source logo file(s)** (ideally the full export set: full
> color, white, black, monochrome — matching the "Logo Variations" panel
> in your guideline) and swap them into `apps/web/public/` and
> `apps/forum/public/`, then replace `Logo.tsx`'s inline SVG with an
> `<img>`/`next/image` reference. Because it's isolated to one component,
> that swap doesn't touch anything else.

Usage rules from the guideline (enforce these in any future marketing
asset, not just the web app): don't change the gradient colors, don't
distort, don't rotate, don't add effects (glow/shadow) beyond what's
defined, don't modify elements. Minimum size 24px. Use full-color on dark
backgrounds, and the white/black variants on light backgrounds per the
"Usage Guidelines" panel.

## Color palette

| Token | Hex | Tailwind class |
|---|---|---|
| Teal | `#00FFA3` | `brand-teal` |
| Blue | `#00B6FF` | `brand-blue` |
| Purple | `#9945FF` | `brand-purple` |
| Violet | `#7A00FF` | `brand-violet` |
| Near-black (background) | `#0D0D0D` | `ink` |
| Dark gray (surface) | `#1A1A1A` | `ink-surface` |

The brand gradient (used for the logo, primary buttons, hero background
glow, role badges) runs teal → blue → purple → violet, top-left to
bottom-right — encoded as `bg-brand-gradient` in the Tailwind preset.

Dark mode is the **only** mode implemented for Phase 1 (per your answer —
dark mode, no light-mode toggle needed yet). `darkMode: "class"` is set on
`<html className="dark">` in both apps' root layouts, so a light theme can
be added later without restructuring anything.

## Typography

Per the guideline:

- **"SOLANA" wordmark:** custom / futuristic / tech typeface (not a
  standard web font — no file was provided).
- **"PASUNDAN":** Poppins SemiBold, wide tracking.
- **Tagline ("BUILD · CONNECT · ELEVATE"):** Poppins Medium, wide tracking.

Implementation choice: **Poppins** is used site-wide for body/UI copy
(`font-sans`, loaded via `next/font/google` in both apps' `fonts.ts`) since
it's explicitly specified for two of the three wordmark elements and reads
well at UI sizes. For the custom "SOLANA" face, **Plus Jakarta Sans**
(`font-display`) is used as a free stand-in for hero headlines, stat
numbers, and the nav wordmark.

**Updated 2026-07-22:** originally Space Grotesk was used here for its
geometric/technical character, but that read as too rigid/cold — swapped to
Plus Jakarta Sans, which keeps a modern weight but has rounder terminals
that fit the "ramah" (friendly) brand voice better. If you have (or want to
commission) the actual custom typeface, swap the `--font-display` variable
in `fonts.ts` and nothing else needs to change.

## Voice

Professional, modern, collaborative, builder-oriented, educational —
explicitly **not** trading/hype/speculation-flavored. This shaped the
landing page copy (`apps/web/src/messages/*.json`): no price talk, no
"gm"/"wagmi" crypto-Twitter voice, focus on learning/building/collaborating.

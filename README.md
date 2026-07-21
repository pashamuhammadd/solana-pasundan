# Solana Pasundan

Monorepo for the Solana Pasundan community platform — a builder-first
community (not trading/meme-coin focused) for the Solana ecosystem in
Pasundan (West Java) and Indonesia.

This is a **Phase 1 scaffold**: a working, properly structured foundation
covering the landing page, wallet-based auth, the builder directory, and a
Reddit-style forum on a subdomain with single sign-on. It is intentionally
not feature-complete — see `docs/ARCHITECTURE.md` for what's built vs. what's
next, and `docs/MOBILE.md` for the Android app plan.

## Stack

- **Monorepo:** Turborepo + pnpm workspaces
- **Web + Forum:** Next.js 15 (App Router), TypeScript, Tailwind CSS
- **i18n:** next-intl (Indonesian default, English toggle) on both apps
- **Backend:** Supabase (Postgres + Auth + RLS)
- **Wallet auth:** Solana Wallet Standard (Phantom / Solflare / Backpack) +
  sign-message verification
- **Deployment target:** Vercel (one project per app)

## Structure

```
apps/
  web/      → solanapasundan.fun (landing, builder directory, wallet auth)
  forum/    → forum.solanapasundan.fun (Reddit-style forum, reads the SSO session)
packages/
  ui/          → shared React components (brand-themed, dark mode)
  database/    → Supabase client wrappers (browser/server/admin) + types
  config/      → shared Tailwind preset, tsconfig, eslint config
supabase/
  migrations/  → SQL schema (profiles, wallets, forum tables, RLS policies)
docs/          → architecture, brand tokens, database, mobile app plan
```

## Getting started

```bash
pnpm install

# copy env vars and fill in your Supabase project's values
cp .env.example .env.local   # then also apps/web/.env.local & apps/forum/.env.local

# run a local Supabase instance (optional but recommended for schema work)
pnpm dlx supabase start
pnpm dlx supabase db reset   # applies supabase/migrations/0001_init.sql

# run both apps in dev mode
pnpm dev
```

- `apps/web` → http://localhost:3000
- `apps/forum` → http://localhost:3001

In production, `apps/web` deploys to `solanapasundan.fun` and `apps/forum`
to `forum.solanapasundan.fun` as two separate Vercel projects sharing one
Supabase project. `NEXT_PUBLIC_COOKIE_DOMAIN=.solanapasundan.fun` is what
makes the login session shared between the two (single sign-on) — see
`docs/ARCHITECTURE.md`.

## Scripts

- `pnpm dev` — run all apps in dev mode (Turborepo)
- `pnpm build` — build all apps
- `pnpm lint` / `pnpm typecheck` — across the whole monorepo

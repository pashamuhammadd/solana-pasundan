# Architecture — Solana Pasundan Platform

This document records the decisions behind the Phase 1 scaffold and what
each piece is for, so a future session (or contributor) doesn't have to
reverse-engineer the "why."

## 1. Monorepo shape

Turborepo + pnpm workspaces, two apps + three shared packages:

- `apps/web` — the main site (`solanapasundan.fun`): landing page, builder
  directory, builder profiles, onboarding, wallet auth API routes.
- `apps/forum` — the forum (`forum.solanapasundan.fun`): Reddit-style
  categories → threads → replies, upvotes, bookmarks. Read-only on auth —
  it never issues its own session, it only reads the cookie the main app
  already set (see §3, SSO).
- `packages/ui` — shared, brand-themed React components used by both apps
  (Button, Navbar, ProfileCard, wallet-connect UI, the placeholder Logo).
- `packages/database` — Supabase client wrappers (browser / server / admin)
  and hand-written TS types mirroring the SQL schema.
- `packages/config` — shared Tailwind preset (brand tokens), tsconfig
  bases, eslint config. Nothing app-specific lives here.

A third app (`apps/mobile`) is intentionally **not** in this monorepo — see
`docs/MOBILE.md` for why and how it stays in sync.

**Why two separate Next.js apps instead of one app with a `/forum` route:**
the user asked for the forum on its own subdomain, which is the natural
unit for a separate Vercel project/deployment, independent scaling, and a
cleaner mental model ("marketing + profiles" vs. "community discussion").
The cost is a second Next.js app to maintain — acceptable at this stage
since both share `packages/ui`/`packages/database`, so there's very little
actual duplication.

## 2. Database (Supabase / Postgres)

See `supabase/migrations/0001_init.sql` for the full schema and
`docs/DATABASE.md` for a table-by-table explanation. Highlights:

- **Single-role model for MVP** — there's no `roles`/`permissions` table.
  Every authenticated user can post to the forum and edit their own
  profile; nothing else needs gating yet. Add a `role` enum + policy
  checks when moderation is actually needed (don't build it speculatively).
- **`role_category`** on `profiles` is the multi-disciplinary field
  (developer / designer / animator / content_creator / founder / investor
  / student / other) — this is what makes the directory work for non-devs.
- **RLS is on for every table.** Public read where it makes sense (profiles,
  forum content), owner-only write. `auth_challenges` has RLS enabled with
  *no* policies at all, so it's default-deny for anon/authenticated — only
  the service-role key (which bypasses RLS) can touch it. That's
  intentional: nonces should never be readable by the client.

## 3. Auth: wallet-first, with a username/password fallback

The user's stated priority: **wallet-based login is primary**, but
username/password should also work, and *every* account must eventually
connect a verified wallet (for future badges/points).

Flow implemented in `apps/web/src/app/api/auth/{challenge,verify}/route.ts`:

1. Client asks for a challenge (`POST /api/auth/challenge` with the wallet
   address) → server generates a nonce, stores it in `auth_challenges`
   (5 min TTL), returns a human-readable message to sign.
2. Client calls `wallet.signMessage()` (no transaction, no fee — the wallet
   UI makes this clear) and posts the signature to
   `POST /api/auth/verify`.
3. Server verifies the ed25519 signature against the stored nonce using
   `tweetnacl`, marks the challenge consumed, then branches:
   - **Known wallet** → sign in as the linked profile.
   - **Logged in, new wallet** → link the wallet to the current account
     (this is how a username/password user later satisfies "wajib connect
     wallet").
   - **Unknown wallet, not logged in** → wallet-first signup: create a new
     `auth.users` row (with a synthetic `<address>@wallet.solanapasundan.fun`
     email — Supabase auth requires an email/phone identity, and this
     account never receives real mail), a minimal `profiles` row with a
     generated username, then redirect the client to `/onboarding` to pick
     a real username/role/skills.
4. Session issuance is a server-side trick: `admin.auth.admin.generateLink`
   + `supabase.auth.verifyOtp` (server-side) sets the `sb-*` session
   cookies directly on the route handler's response — the browser never
   sees a magic link, it just ends up authenticated.

**Known limitation to fix before real traffic:** the upvote counters in
the forum (`forum_threads.upvote_count`) are updated with a read-then-write
in a server action rather than an atomic SQL increment — fine for an MVP
with low concurrency, but should become a `increment_thread_upvotes(id)`
Postgres function before the forum has real concurrent voters.

## 4. Single sign-on across the two subdomains

`@supabase/ssr`'s cookie options accept a `domain`. Both apps read
`NEXT_PUBLIC_COOKIE_DOMAIN=.solanapasundan.fun` from the environment and
pass it through — so a session cookie set by `apps/web` at
`solanapasundan.fun` is also sent to `forum.solanapasundan.fun`. The forum
app therefore has **no login of its own**: if there's no session, it shows
a "log in at solanapasundan.fun" link. This matches the requirement
("single sign-on") without needing a second identity provider or a
cross-domain token exchange.

## 5. i18n

Both apps use `next-intl` with `id` (default) and `en`, routed via a
`[locale]` segment (`/id/...`, `/en/...`) and a `middleware.ts` that
negotiates the locale. Message files live in `src/messages/{id,en}.json`
per app. This was chosen over a single shared messages package because the
two apps' vocabularies barely overlap (marketing copy vs. forum UI copy) —
sharing would have added an indirection for no real benefit.

## 6. Brand system

See `docs/BRAND.md`. Short version: the real brand guideline (logo +
palette + type) was reviewed as an image, not supplied as files, so the
Tailwind preset encodes the exact colors/typography decisions, but the
logo itself is a **placeholder SVG approximation** in
`packages/ui/src/Logo.tsx` until the real vector file is provided.

## 7. What's deliberately not built yet

Kept out of Phase 1 on purpose (avoid over-engineering ahead of need):

- Event/hackathon registration (user said this isn't a priority yet).
- File uploads for project showcases (portfolio links only, per your answer).
- Badges/points UI (the `badges`/`profile_badges` tables exist so the
  schema won't need a breaking migration later, but there's no awarding
  logic or UI).
- Any admin/moderation surface (categories are seeded via migration; no
  role system to gate a moderation UI yet).
- Real-time forum updates (currently server-rendered + `revalidatePath`;
  fine at low traffic, revisit with Supabase Realtime if the forum gets busy).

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

The user's stated priority: **wallet-based login is primary**, and *every*
account must eventually connect a verified wallet (for future
badges/points), but a username/password fallback should also work.

**Updated 2026-07-22: the fallback is now built.** `/api/auth/register` and
`/api/auth/login` (`apps/web/src/lib/username-auth.ts`) implement it using
the exact same shadow-email trick as wallet auth: Supabase Auth requires an
email identity, so a password account gets a deterministic
`<username>@user.solanapasundan.fun` address (different subdomain than
wallet's `@wallet.solanapasundan.fun`, so the two auth methods never
collide). Registration goes through the service-role admin client
(`admin.auth.admin.createUser` with `email_confirm: true`) for the same
reason wallet signup does — a plain client-side `supabase.auth.signUp()`
would require confirming an email that can never receive mail. Unlike
wallet auth, a password account genuinely has a password, so login/register
both call `supabaseServer.auth.signInWithPassword()` directly instead of
the generateLink/verifyOtp workaround. Both routes are rate-limited the
same way as the wallet endpoints (`apps/web/src/lib/rate-limit.ts`), and
login returns a deliberately generic "username or password wrong" error to
avoid username enumeration.

This also means the "logged in, new wallet" branch in `/api/auth/verify`
(step 3 below) is **no longer dead code** — a password-registered user can
now hit that path for real by clicking "Connect Wallet" from the navbar
while already logged in (`AuthNav` shows a Connect Wallet prompt whenever
`profiles.primary_wallet_address` is null), which is exactly the "every
account eventually connects a wallet" flow this branch was originally built
for.

Known limitation: if `profiles.username` changes later (e.g. via
onboarding), the password login identity stays tied to the ORIGINAL
username used at registration, since the shadow email is fixed at account
creation. Not fixed yet — acceptable for now, revisit if it causes real
confusion.

Flow implemented in `apps/web/src/app/api/auth/{challenge,verify}/route.ts`:

1. Client asks for a challenge (`POST /api/auth/challenge` with the wallet
   address) → server generates a nonce, stores it in `auth_challenges`
   (5 min TTL), returns a human-readable message to sign. The message
   includes the app's domain (`buildChallengeMessage` reads
   `NEXT_PUBLIC_SITE_URL`) so a signature obtained via a phishing site that
   forwards this API can't be silently replayed elsewhere — the signed text
   itself states which site the signature is valid for (SIWS/SIWE-style
   domain binding, added 2026-07-22 after an audit flagged the original
   message as domain-unbound).
2. Client calls `wallet.signMessage()` (no transaction, no fee — the wallet
   UI makes this clear) and posts the signature to
   `POST /api/auth/verify`.
3. Server verifies the ed25519 signature against the stored nonce using
   `tweetnacl`, atomically claims the challenge (`UPDATE ... WHERE
   consumed_at IS NULL`, so a double-submit from a flaky connection can't
   race through account creation twice), then branches:
   - **Known wallet** → sign in as the linked profile.
   - **Logged in, new wallet** → link the wallet to the current account
     (this is how a username/password user later satisfies "wajib connect
     wallet" — see the fallback note above, this path is currently dead
     code).
   - **Unknown wallet, not logged in** → wallet-first signup: create a new
     `auth.users` row (with a synthetic `<address>@wallet.solanapasundan.fun`
     email — Supabase auth requires an email/phone identity, and this
     account never receives real mail), a minimal `profiles` row with a
     generated username, then redirect the client to `/onboarding` to pick
     a real username/role/skills. Every write in this branch is
     error-checked; if the profile or wallet_link insert fails, the
     just-created `auth.users` row is deleted (cascades to profiles/
     wallet_links) rather than leaving a signed-in user with no profile row.
4. Session issuance is a server-side trick: `admin.auth.admin.generateLink`
   + `supabase.auth.verifyOtp` (server-side) sets the `sb-*` session
   cookies directly on the route handler's response — the browser never
   sees a magic link, it just ends up authenticated.

Both `/api/auth/challenge` and `/api/auth/verify` are rate-limited
per-wallet and per-IP (`apps/web/src/lib/rate-limit.ts`, backed by the
`rate_limit_hits` table — see `supabase/migrations/0003_rate_limit_hits.sql`
for why this is a plain Postgres table instead of Redis/Upstash). Without
this, a throwaway Solana keypair costs nothing to generate, so the endpoints
were previously open to unlimited fake-account creation.

**Fixed 2026-07-22 (was a known limitation):** the upvote/comment counters
in the forum (`forum_threads.upvote_count`/`.comment_count`) used to be
updated by a client-scoped UPDATE, which the `forum_threads` RLS policy
(`auth.uid() = author_id`) silently filtered to 0 rows whenever anyone other
than the thread's own author voted or replied — counters only moved for
self-interaction. Both are now atomic `SECURITY DEFINER` Postgres functions
(`increment_thread_upvotes`/`decrement_thread_upvotes`, and the
comment-count trigger) — see `supabase/migrations/0002_fix_forum_counters.sql`.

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
Tailwind preset encodes the exact colors/typography decisions. **Updated
2026-07-22:** `Logo.tsx` now renders the real `/logo.png` (root-relative —
must exist in both apps' `public/` folders) instead of the earlier
placeholder SVG approximation. Display typography also swapped from Space
Grotesk to Plus Jakarta Sans the same day — see `docs/BRAND.md` §Typography.

## 7. What's deliberately not built yet

Kept out on purpose (avoid over-engineering ahead of need):

- Event/hackathon registration (not a priority yet).
- Grant Center (explicitly deferred — no grants in this phase).
- File uploads anywhere (avatars, showcase cover images) — external URL
  links only, per the original decision. Revisit with Supabase Storage if
  that ever changes.
- Notifications (email or in-app) — none yet, by choice.
- Forum search (Builder Directory search shipped 2026-07-22; forum search
  is queued for when the forum itself becomes a priority).
- Any admin/moderation surface (categories are seeded via migration; no
  role system to gate a moderation UI yet — still "too early" per the
  2026-07-22 planning round).
- Real-time forum updates (currently server-rendered + `revalidatePath`;
  fine at low traffic, revisit with Supabase Realtime if the forum gets busy).

## 8. Phase 2 additions (2026-07-22)

- **Builder Directory search** — `/builders` now takes `?q=` and `?role=`
  query params, filtered server-side via a single `.or()` PostgREST filter
  (username/display_name `ilike`, skill_tags `contains`). Plain `<form
  method="get">`, no client JS required.
- **Showcase Project** — see `docs/DATABASE.md` §showcase_projects.
- **Badge auto-award** — see `docs/DATABASE.md` §badges / profile_badges.
- **Dev Log** (`/devlog`) — pulls commit history live from the public
  GitHub REST API (`apps/web/src/app/[locale]/devlog/page.tsx`), cached 5
  minutes via Next's fetch `revalidate`. No database involved. Set
  `GITHUB_TOKEN` in the environment if the repo ever goes private, or to
  raise the 60 req/hr unauthenticated limit.
- **Vercel Analytics** — `<Analytics />` from `@vercel/analytics/next`
  wired into both apps' root layouts. Still needs to be turned on per
  project in the Vercel dashboard (Project → Analytics tab) — installing
  the package alone doesn't start collecting data.
- **Landing page** — real Hero/About/Vision sections, live animated
  counters (`AnimatedCounter`, `packages/ui/src/AnimatedCounter.tsx`) for
  registered builders / showcased projects / forum threads instead of
  hardcoded zeros, and a lightweight `Reveal` scroll-in wrapper
  (IntersectionObserver-based, no animation library, respects
  `prefers-reduced-motion`).
- **Real logo** — `Logo` in `packages/ui/src/Logo.tsx` now renders
  `/logo.png` (root-relative), which must exist in **both**
  `apps/web/public/logo.png` and `apps/forum/public/logo.png` — same
  per-app-copy pattern already used for `favicon.svg`.

## 9. Phase 3 additions (2026-07-22)

- **Username/password auth** — see §3 above and
  `docs/DATABASE.md`/`apps/web/src/lib/username-auth.ts`. `/register` page
  plus a `LoginModal` (`packages/ui/src/LoginModal.tsx`) reachable from a
  single "Login" CTA in the navbar (`AuthNav`,
  `apps/web/src/components/AuthNav.tsx`), which also swaps to an
  `@username` + logout view once authenticated, and shows a "Connect
  Wallet" prompt instead of hiding it entirely when a password-registered
  user hasn't linked a wallet yet.
- **Shared `Footer`** (`packages/ui/src/Footer.tsx`) — brand blurb + quick
  links + optional social icons (only rendered if
  `NEXT_PUBLIC_TWITTER_URL`/`NEXT_PUBLIC_GITHUB_URL`/`NEXT_PUBLIC_DISCORD_URL`
  are set), used by both apps' layouts instead of each hand-rolling its own.
  On `apps/web` the footer moved from being landing-page-only (it lived
  inside `page.tsx`) to site-wide in `layout.tsx`, matching how the forum
  app already worked.
- **Friendlier display font** — see `docs/BRAND.md` §Typography (Space
  Grotesk → Plus Jakarta Sans).
- **Hover micro-interactions** — nav links get a sliding gradient underline,
  the navbar logo scales slightly, `Button` gets a subtle
  scale-up/scale-down on hover/press, and cards (`FocusCard`, `ProfileCard`,
  `ShowcaseCard`) lift + glow on hover. All pure CSS transitions (Tailwind
  `transition-*`/`hover:*` utilities) — no animation library, negligible
  perf cost even on low-end phones.

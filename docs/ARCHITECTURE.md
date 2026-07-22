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

## 10. SEO (2026-07-22)

Both apps are now set up for indexing (`solanapasundan.fun` +
`forum.solanapasundan.fun` as separate properties in Google Search
Console — verify each one separately; a single `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`
covers `apps/web`, the forum doesn't have its own verification wired in
yet since it's lower-priority).

- **Per-page metadata** — every route now exports its own
  `generateMetadata` (`apps/{web,forum}/src/lib/seo.ts` has the shared
  `buildPageMetadata` helper) instead of one static title/description for
  the whole site. Dynamic pages (builder profile, showcase detail,
  category, thread) pull the actual record and 404 gracefully
  (`{ robots: { index: false, follow: false } }`) if it doesn't exist,
  rather than throwing.
- **Title template** — the root layout sets `title: { default, template:
  "%s · Solana Pasundan" }`; every child page just returns a bare title
  (e.g. `"Builder Directory"`) and the brand suffix is appended
  automatically. Don't reuse the site name inside a page-level title (it
  would double up) — see how `meta.home.title` is phrased in the messages
  files for the pattern.
- **Canonical + hreflang** — `buildPageMetadata` sets `alternates.canonical`
  and `alternates.languages` (id/en/x-default) for every page, pointing at
  the un-prefixed path so query-string variants (e.g. `/builders?q=...`)
  all consolidate to one canonical URL instead of being crawled as
  duplicates.
- **`noindex` pages** — gated/low-value routes (`/register`, `/onboarding`,
  `/showcase/new`, `/new-thread`) get `robots: { index: false }` via their
  own metadata rather than being blocked in `robots.txt` — blocking crawl
  entirely would hide the noindex tag from Google and can backfire (see
  the comment in `apps/{web,forum}/src/app/robots.ts`).
- **`robots.ts` / `sitemap.ts`** — both apps have Next's file-convention
  metadata routes (`src/app/robots.ts`, `src/app/sitemap.ts`, NOT inside
  `[locale]/`). Sitemaps are generated from the database (every builder
  profile, showcase project, forum category, and forum thread, in both
  locales) via a new **cookie-free public Supabase client**
  (`createSupabasePublicClient`, `packages/database/src/client-public.ts`)
  — needed because `sitemap.ts`/`robots.ts`/`opengraph-image.tsx` aren't
  guaranteed to run inside a request context the way pages are, so
  `next/headers`' `cookies()` (required by the normal server client) isn't
  safe to call there. Only ever touches public-read tables.
- **OpenGraph / Twitter card images** — `next/og`'s `ImageResponse` (built
  into Next, no extra dependency) generates share-card images on the fly.
  A brand-gradient default at `[locale]/opengraph-image.tsx` in each app,
  plus **personalized** ones for builder profiles and showcase projects
  (display name/role/skills, or project title/tagline/tags) that fetch the
  real record. Deliberately doesn't depend on the user's `logo.png` being
  present in `public/` — it's all drawn with CSS gradients + text, so it
  renders correctly with or without that file.
- **JSON-LD structured data** — `Organization` (site-wide, in
  `apps/web`'s root layout), `WebSite` + `SearchAction` (home page, powers
  a sitelinks search box if Google ever grants one), `ProfilePage`/`Person`
  (builder profile), `CreativeWork` (showcase detail), and
  `DiscussionForumPosting` (forum thread — Google's schema for indexable
  forum discussions, includes upvote/reply counts as
  `InteractionCounter`s). All rendered via a shared `jsonLdHtml()` helper
  that escapes `<` in the serialized JSON — several of these objects embed
  user-generated content (bios, project descriptions, thread bodies),
  and a literal `</script>` in that content would otherwise break out of
  the script tag.
- **Not done yet**: a real Search Console property hasn't been registered
  (env var is present but empty until you do), and the forum app has no
  verification tag of its own. Submitting both sitemaps
  (`solanapasundan.fun/sitemap.xml`,
  `forum.solanapasundan.fun/sitemap.xml`) in Search Console once verified
  is the fastest way to get initial indexing moving, rather than waiting
  for organic discovery.

### ESLint disabled during `next build`

Both apps' `next.config.mjs` now set `eslint: { ignoreDuringBuilds: true }`.
This workspace has repeatedly hit `next build` failing with "Failed to
load config '@solana-pasundan/config/eslint'" on the primary dev machine
(Windows, project folder under OneDrive-synced Desktop) — pnpm's
symlinked `node_modules` layout doesn't always resolve reliably once
OneDrive's sync/reparse-point behavior gets involved, even though
`packages/config` correctly declares `eslint-config-next` /
`eslint-config-prettier` as its own dependencies and a clean reinstall
fixes it *temporarily*. Since `next build` treats a failed ESLint config
load as fatal (not a warning) by default, this one flaky step was
blocking otherwise-successful builds. TypeScript's own type-check is
unaffected and still runs (and still fails the build on real errors) —
this only skips the separate ESLint pass. Run `pnpm lint` on its own when
you want lint feedback, or rely on CI/an editor where the symlink issue
doesn't reproduce.

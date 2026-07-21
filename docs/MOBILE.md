# Mobile App — Solana Pasundan (Android)

Status: **planning only** — no Android Studio project exists yet in this
repo. This document is the contract the mobile app builds against, so it
can be started in parallel with the web app (per your answer) without the
two drifting apart. Say the word and a starter Android Studio project
(Kotlin + Jetpack Compose) can be generated as a follow-up — it wasn't
included in this pass since it's a fundamentally different toolchain
(Gradle/Kotlin) than the Turborepo/JS monorepo this scaffold focuses on,
and mixing them in one repo buys little (Turborepo's task graph doesn't
help a Gradle build).

## Why native Kotlin, not React Native

You said "terserah, asal hasilnya bagus" but also that you're building it
in Android Studio — read together as native Android intent. Reasons this
is the right call here, not just deference:

- **Solana Mobile Wallet Adapter (MWA)** — the standard, Solana
  Mobile-endorsed way to connect a wallet on Android — has first-class
  Kotlin support (`mobile-wallet-adapter-clientlib-ktx`) and the reference
  implementations from Phantom/Solflare/Backpack all target it natively.
  React Native support exists but trails the native SDK in maturity.
- An "X-like" feed with smooth like/bookmark/reply interactions benefits
  from Compose's animation APIs and native scroll performance more than a
  bridge-based RN list would.
- You're a solo maintainer for now (per your answer) — one native codebase
  with excellent tooling (Android Studio) is easier to reason about alone
  than a cross-platform abstraction layer you'd be debugging solo.

Trade-off you're accepting: no code sharing with the Next.js apps, and
iOS (when you get there) is a second native codebase, not "add a target."
That's consistent with your answer that iOS isn't planned yet.

## What the mobile app talks to

Everything the mobile app needs already exists — it's the **same Supabase
project** the web/forum apps use, plus two REST endpoints for wallet auth.
No separate mobile backend.

### 1. Wallet auth (reuses the web app's endpoints)

`POST https://solanapasundan.fun/api/auth/challenge` and
`POST https://solanapasundan.fun/api/auth/verify` (see
`apps/web/src/app/api/auth/*`) are plain JSON REST endpoints — the mobile
app calls them directly:

1. Connect wallet via **Mobile Wallet Adapter**
   (`ActivityResultSender` + `MobileWalletAdapter().transact { ... }`) to
   get the public key.
2. `POST /api/auth/challenge` with `{ walletAddress }` → get the message.
3. `authorize + signMessages` via MWA to get the signature.
4. `POST /api/auth/verify` with `{ walletAddress, signature, provider }`.
5. The response body includes `session.accessToken` / `session.refreshToken`
   (browsers additionally get the same session via `Set-Cookie`, which the
   mobile HTTP client should just ignore). Hand the two tokens to the
   **Supabase Kotlin SDK** (`io.github.jan-tennert.supabase:auth-kt`) via
   `importSession(...)` so subsequent Postgrest calls are authenticated
   the same way the web app's are.

### 2. Everything else: direct Supabase access

Once authenticated, the app talks to Postgrest/Supabase directly with the
Kotlin SDK — same tables, same RLS policies as the web apps:

- **Feed / forum:** `forum_threads`, `forum_posts`, `forum_votes`,
  `bookmarks` — the "X-like" home feed is a paginated query over
  `forum_threads` (`.order("created_at", desc).range(...)`), each item
  rendered as a post card with like (upvote), reply, and bookmark actions
  that map 1:1 to the same tables `apps/forum`'s server actions write to.
  A vote cast on mobile shows up on the web forum and vice versa —
  there's no sync step, it's the same rows.
- **Profiles / builder directory:** `profiles` table, same as
  `apps/web/src/app/[locale]/builders/*`.
- **Realtime (optional, not required for MVP):** Supabase Realtime
  channels on `forum_posts`/`forum_votes` would give live-updating feeds
  without polling — worth adding once the forum has enough activity for
  it to matter.

## Suggested screen map (X-like structure)

- **Home** — feed of recent threads across categories (or a followed
  subset later), like/reply/bookmark inline.
- **Categories** — same six categories seeded in
  `supabase/migrations/0001_init.sql`.
- **Thread detail** — thread body + flat reply list (matches the web
  forum's Phase 1 structure; nested replies are a schema-supported future
  upgrade, see `docs/DATABASE.md`).
- **Builders** — directory + profile detail (mirrors `apps/web`'s
  `/builders` pages).
- **Profile / Onboarding** — wallet status, role/skills editing; reuses
  the same `profiles` fields as the web onboarding form.

## Suggested stack

- Kotlin + Jetpack Compose + Material 3
- `io.github.jan-tennert.supabase` (Kotlin Supabase SDK) for
  Postgrest/Auth/Realtime
- `com.solanamobile:mobile-wallet-adapter-clientlib-ktx` for wallet connect
- Coil for image loading, Retrofit/OkHttp for the two custom auth endpoints

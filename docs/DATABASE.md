# Database — Solana Pasundan

Schema lives in `supabase/migrations/0001_init.sql`. This is a
table-by-table explanation of the *why*, not a restatement of the SQL.

## profiles

One row per `auth.users` row (same `id`, FK'd with `on delete cascade`).
Not auto-created on signup — see `docs/ARCHITECTURE.md` §3: wallet-first
signups get a minimal row with a generated username immediately (so the
FK from `wallet_links` always has something to point at), then
`/onboarding` lets the person fill in the real values.

`role_category` is a Postgres enum, not a free-text field or a separate
table, because the option set is fixed and small (developer / designer /
animator / content_creator / founder / investor / student / other) — an
enum gives you a DB-level constraint for free without the overhead of a
join. If the category list needs to grow arbitrarily later (unlikely,
given the target audience list in the project brief), migrate it to a
lookup table then.

`skill_tags text[]` — a plain array rather than a join table
(`profile_skills` + `skills`). Chosen because skills here are free-form
labels for display/filtering, not a controlled vocabulary that needs its
own metadata (no skill-level pages, no skill icons planned). Revisit if
you want a "browse by skill" page with normalized skill names.

## wallet_links / profiles.primary_wallet_address

Deliberately split: `profiles.primary_wallet_address` is a denormalized
fast-path column (avoids a join for the common "show the wallet badge on
this profile" case), while `wallet_links` is the source of truth and
supports **multiple wallets per profile** — the schema doesn't block a
future "connect a second wallet" feature even though the UI doesn't expose
it yet.

## auth_challenges

Short-lived nonces for the wallet sign-in flow. RLS is enabled with zero
policies — meaning anon/authenticated roles get a hard default-deny on
every operation, and only the service-role key (used exclusively in the
`/api/auth/*` route handlers) can read or write it. This is intentional:
a client that could read pending nonces would make the challenge-response
scheme pointless.

## forum_categories / forum_threads / forum_posts

Standard Reddit-shaped structure: categories → threads → posts (replies).
`forum_posts.parent_post_id` is nullable and self-referencing, so nested
replies are possible even though the Phase 1 UI renders posts as a flat
list under a thread — the data model doesn't need to change when nested
reply UI is added.

`forum_threads.comment_count` and `.upvote_count` are denormalized
counters. `comment_count` is kept in sync by a trigger
(`forum_posts_after_insert`) — safe because it's a single `+1` on insert.
`upvote_count` is **not** trigger-maintained; it's updated by the Next.js
server action with a read-then-write, which has a race condition under
concurrent votes. Documented as a known limitation in
`docs/ARCHITECTURE.md` §3 — replace with a `SECURITY DEFINER` Postgres
function (`increment_thread_upvotes`) that does `upvote_count = upvote_count + 1`
in a single atomic statement before the forum has meaningful traffic.

## forum_votes / bookmarks

Polymorphic-by-convention (`votable_type` / `votable_id` instead of two
FK columns per votable type) so voting and bookmarking can extend to
`forum_posts` later without a schema change — the Phase 1 UI only wires up
thread-level upvote/bookmark, but replies already fit the same table.
`unique (voter_id, votable_type, votable_id)` is what makes "toggle" voting
correct (one vote per user per thing).

## badges / profile_badges

Empty of application logic on purpose — these tables exist purely so the
"reputasi & poin kontribusi" item from the project brief doesn't require a
migration that touches `profiles` later. No awarding logic, no UI yet.

## Row Level Security

Every table has RLS **on**. The pattern used throughout: public `select`
where the content is meant to be browsable (profiles, forum content,
badges), and `auth.uid() = <owner column>` for `insert`/`update`. There is
currently no admin/moderator override policy anywhere — with the
single-role model, nobody (including you) can edit someone else's thread
through the app; category management and any moderation must go through
the Supabase dashboard or a service-role script until a role system exists.

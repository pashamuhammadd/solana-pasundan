-- Minimal rate-limiting store for /api/auth/challenge and /api/auth/verify.
--
-- These two routes were previously unlimited: a throwaway Solana keypair
-- costs nothing to generate, so anyone could script unlimited challenge +
-- verify calls and mass-create fake accounts. This table backs a simple
-- sliding-window counter checked from the service-role key only (same
-- default-deny RLS pattern as auth_challenges — no policies).
--
-- This is intentionally the simplest thing that works (a Postgres table),
-- not a Redis/Upstash setup, to avoid adding a new external dependency for
-- an early-stage community. If traffic grows enough that this becomes a
-- bottleneck, swap it for @upstash/ratelimit without changing the call
-- sites (see apps/web/src/lib/rate-limit.ts).
create table public.rate_limit_hits (
  id uuid primary key default gen_random_uuid(),
  key text not null,
  created_at timestamptz not null default now()
);

alter table public.rate_limit_hits enable row level security;

create index rate_limit_hits_key_created_idx on public.rate_limit_hits (key, created_at desc);

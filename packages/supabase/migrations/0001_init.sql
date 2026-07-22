-- Solana Pasundan — initial schema
-- Covers: builder profiles (multi-disiplin), Solana wallet linking +
-- sign-message verification, and a Reddit-style forum (categories,
-- threads, posts, votes, bookmarks). Single-role model for MVP — no
-- separate roles/permissions table yet (see docs/ARCHITECTURE.md).

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ---------------------------------------------------------------------
-- profiles
-- One row per auth.users row. Created via a trigger on signup (email,
-- username/password, or wallet-first signup — see docs/ARCHITECTURE.md
-- for the wallet auth flow).
-- ---------------------------------------------------------------------
create type public.role_category as enum (
  'developer',
  'designer',
  'animator',
  'content_creator',
  'founder',
  'investor',
  'student',
  'other'
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (char_length(username) between 3 and 32),
  display_name text not null,
  bio text,
  avatar_url text,
  role_category public.role_category not null default 'other',
  skill_tags text[] not null default '{}',
  portfolio_url text,
  github_url text,
  twitter_url text,
  website_url text,
  primary_wallet_address text unique,
  wallet_verified_at timestamptz,
  locale text not null default 'id' check (locale in ('id', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

create policy "Profiles are publicly readable"
  on public.profiles for select
  using (true);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ---------------------------------------------------------------------
-- wallet_links
-- Supports multiple wallets per profile long-term; `profiles.primary_wallet_address`
-- stays as the fast-path denormalized column used for display + auth.
-- ---------------------------------------------------------------------
create table public.wallet_links (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  wallet_address text not null unique,
  provider text not null check (provider in ('phantom', 'solflare', 'backpack', 'other')),
  verified_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.wallet_links enable row level security;

create policy "Users can view their own wallet links"
  on public.wallet_links for select
  using (auth.uid() = profile_id);

create policy "Users can insert their own wallet links"
  on public.wallet_links for insert
  with check (auth.uid() = profile_id);

-- ---------------------------------------------------------------------
-- auth_challenges
-- Short-lived nonces for "sign message to prove wallet ownership".
-- Only ever read/written by the server via the service-role key —
-- intentionally no policies here, so RLS default-denies anon/authenticated.
-- ---------------------------------------------------------------------
create table public.auth_challenges (
  id uuid primary key default gen_random_uuid(),
  wallet_address text not null,
  nonce text not null,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.auth_challenges enable row level security;

create index auth_challenges_wallet_address_idx on public.auth_challenges (wallet_address);

-- ---------------------------------------------------------------------
-- forum: categories / threads / posts / votes / bookmarks
-- ---------------------------------------------------------------------
create table public.forum_categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  icon text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.forum_categories enable row level security;

create policy "Categories are publicly readable"
  on public.forum_categories for select
  using (true);

-- Category management is service-role only for MVP (no admin role yet).

create table public.forum_threads (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.forum_categories(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 180),
  slug text not null,
  body text not null,
  is_pinned boolean not null default false,
  is_locked boolean not null default false,
  upvote_count int not null default 0,
  comment_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (category_id, slug)
);

create trigger forum_threads_set_updated_at
  before update on public.forum_threads
  for each row execute function public.set_updated_at();

alter table public.forum_threads enable row level security;

create policy "Threads are publicly readable"
  on public.forum_threads for select
  using (true);

create policy "Authenticated users can create threads"
  on public.forum_threads for insert
  with check (auth.uid() = author_id);

create policy "Authors can update their own threads"
  on public.forum_threads for update
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

create index forum_threads_category_idx on public.forum_threads (category_id, created_at desc);

create table public.forum_posts (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.forum_threads(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  parent_post_id uuid references public.forum_posts(id) on delete cascade,
  body text not null check (char_length(body) > 0),
  upvote_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create trigger forum_posts_set_updated_at
  before update on public.forum_posts
  for each row execute function public.set_updated_at();

alter table public.forum_posts enable row level security;

create policy "Posts are publicly readable"
  on public.forum_posts for select
  using (true);

create policy "Authenticated users can reply"
  on public.forum_posts for insert
  with check (auth.uid() = author_id);

create policy "Authors can update their own posts"
  on public.forum_posts for update
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

create index forum_posts_thread_idx on public.forum_posts (thread_id, created_at asc);

-- Keep forum_threads.comment_count in sync.
create or replace function public.increment_thread_comment_count()
returns trigger as $$
begin
  update public.forum_threads
    set comment_count = comment_count + 1
    where id = new.thread_id;
  return new;
end;
$$ language plpgsql;

create trigger forum_posts_after_insert
  after insert on public.forum_posts
  for each row execute function public.increment_thread_comment_count();

create table public.forum_votes (
  id uuid primary key default gen_random_uuid(),
  voter_id uuid not null references public.profiles(id) on delete cascade,
  votable_type text not null check (votable_type in ('thread', 'post')),
  votable_id uuid not null,
  value smallint not null check (value in (1, -1)),
  created_at timestamptz not null default now(),
  unique (voter_id, votable_type, votable_id)
);

alter table public.forum_votes enable row level security;

create policy "Users can view their own votes"
  on public.forum_votes for select
  using (auth.uid() = voter_id);

create policy "Users can cast votes"
  on public.forum_votes for insert
  with check (auth.uid() = voter_id);

create policy "Users can change their own vote"
  on public.forum_votes for update
  using (auth.uid() = voter_id)
  with check (auth.uid() = voter_id);

create policy "Users can remove their own vote"
  on public.forum_votes for delete
  using (auth.uid() = voter_id);

create table public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  votable_type text not null check (votable_type in ('thread', 'post')),
  target_id uuid not null,
  created_at timestamptz not null default now(),
  unique (profile_id, votable_type, target_id)
);

alter table public.bookmarks enable row level security;

create policy "Users can manage their own bookmarks"
  on public.bookmarks for all
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

-- ---------------------------------------------------------------------
-- badges (structure ready for the "reputasi & poin kontribusi" roadmap
-- item — not surfaced in the UI yet, MVP just needs the tables to exist
-- so we don't have to migrate profile data later).
-- ---------------------------------------------------------------------
create table public.badges (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  icon_url text,
  created_at timestamptz not null default now()
);

alter table public.badges enable row level security;

create policy "Badges are publicly readable"
  on public.badges for select
  using (true);

create table public.profile_badges (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  badge_id uuid not null references public.badges(id) on delete cascade,
  awarded_at timestamptz not null default now(),
  primary key (profile_id, badge_id)
);

alter table public.profile_badges enable row level security;

create policy "Profile badges are publicly readable"
  on public.profile_badges for select
  using (true);

-- ---------------------------------------------------------------------
-- Seed: starter categories for the forum
-- ---------------------------------------------------------------------
insert into public.forum_categories (slug, name, description, sort_order) values
  ('general', 'General Discussion', 'Diskusi umum seputar Solana Pasundan.', 0),
  ('dev-talk', 'Dev Talk', 'Diskusi teknis: smart contract, Anchor, Rust, tooling.', 1),
  ('design-art', 'Design & Art', 'Showcase dan diskusi untuk designer, animator, dan artist.', 2),
  ('showcase', 'Project Showcase', 'Pamerkan proyek yang sedang atau sudah kamu bangun.', 3),
  ('events', 'Events & Meetups', 'Info meetup, workshop, dan hackathon.', 4),
  ('grants-jobs', 'Grants & Jobs', 'Info grant, lowongan, dan kolaborasi.', 5)
on conflict (slug) do nothing;

-- Showcase Project: builders can submit their own project to a public
-- gallery (self-serve, no admin/CMS step — matches the single-role model).
create table public.showcase_projects (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  slug text not null,
  tagline text not null check (char_length(tagline) between 3 and 160),
  description text not null check (char_length(description) > 0),
  cover_image_url text,
  project_url text,
  repo_url text,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, slug)
);

create trigger showcase_projects_set_updated_at
  before update on public.showcase_projects
  for each row execute function public.set_updated_at();

alter table public.showcase_projects enable row level security;

create policy "Showcase projects are publicly readable"
  on public.showcase_projects for select
  using (true);

create policy "Users can submit their own showcase projects"
  on public.showcase_projects for insert
  with check (auth.uid() = profile_id);

create policy "Users can update their own showcase projects"
  on public.showcase_projects for update
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

create policy "Users can delete their own showcase projects"
  on public.showcase_projects for delete
  using (auth.uid() = profile_id);

create index showcase_projects_profile_idx on public.showcase_projects (profile_id, created_at desc);
create index showcase_projects_created_idx on public.showcase_projects (created_at desc);

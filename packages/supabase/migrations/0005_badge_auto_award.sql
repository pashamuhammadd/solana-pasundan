-- Auto-award the "Kontributor Aktif" badge once a builder has created at
-- least 5 forum threads/replies combined. SECURITY DEFINER is required
-- because profile_badges has no INSERT policy for regular users (it's a
-- system-awarded table, not user-writable) — same pattern as the counter
-- fix in 0002_fix_forum_counters.sql. Safe here because the function only
-- ever inserts a badge that already exists in `badges`, tied to the exact
-- author of the row that triggered it — nothing caller-controlled reaches
-- the INSERT.
insert into public.badges (slug, name, description, icon_url) values
  ('kontributor-aktif', 'Kontributor Aktif', 'Diberikan otomatis setelah membuat minimal 5 thread atau balasan di forum.', null)
on conflict (slug) do nothing;

create or replace function public.award_active_contributor_badge()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile_id uuid;
  v_activity_count int;
  v_badge_id uuid;
begin
  v_profile_id := new.author_id;

  select count(*) into v_activity_count
  from (
    select id from public.forum_threads where author_id = v_profile_id
    union all
    select id from public.forum_posts where author_id = v_profile_id
  ) activity;

  if v_activity_count >= 5 then
    select id into v_badge_id from public.badges where slug = 'kontributor-aktif';
    if v_badge_id is not null then
      insert into public.profile_badges (profile_id, badge_id)
      values (v_profile_id, v_badge_id)
      on conflict (profile_id, badge_id) do nothing;
    end if;
  end if;

  return new;
end;
$$;

create trigger forum_threads_award_badge
  after insert on public.forum_threads
  for each row execute function public.award_active_contributor_badge();

create trigger forum_posts_award_badge
  after insert on public.forum_posts
  for each row execute function public.award_active_contributor_badge();

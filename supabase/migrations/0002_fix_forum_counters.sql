-- Fix: forum_threads.upvote_count / comment_count silently failed to update
-- whenever anyone other than the thread's own author voted or replied.
--
-- Root cause: the increment/decrement UPDATEs ran through the regular
-- user-scoped Supabase client, and the only UPDATE policy on forum_threads
-- is `auth.uid() = author_id`. PostgREST doesn't error on a zero-row
-- RLS-filtered UPDATE, so the counters just silently stayed unchanged for
-- every interaction that wasn't "vote/reply on your own thread." The
-- read-then-write pattern was also a plain race condition on top of that.
--
-- Fix: two SECURITY DEFINER functions that do the increment/decrement
-- atomically in a single UPDATE, bypassing the author-only RLS check (safe
-- to do here because the only thing these functions can ever do is nudge a
-- single int column by exactly 1, nothing caller-controlled). Only
-- `authenticated` can call them — matches "must be logged in to vote/reply."

create or replace function public.increment_thread_upvotes(p_thread_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.forum_threads
  set upvote_count = upvote_count + 1
  where id = p_thread_id;
$$;

create or replace function public.decrement_thread_upvotes(p_thread_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.forum_threads
  set upvote_count = greatest(upvote_count - 1, 0)
  where id = p_thread_id;
$$;

revoke all on function public.increment_thread_upvotes(uuid) from public;
revoke all on function public.decrement_thread_upvotes(uuid) from public;
grant execute on function public.increment_thread_upvotes(uuid) to authenticated;
grant execute on function public.decrement_thread_upvotes(uuid) to authenticated;

-- Same bug, same fix, for the comment_count trigger: replying to someone
-- else's thread previously never updated their comment_count either.
create or replace function public.increment_thread_comment_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.forum_threads
    set comment_count = comment_count + 1
    where id = new.thread_id;
  return new;
end;
$$;

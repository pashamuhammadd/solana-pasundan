"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSupabaseServerClient } from "@/lib/supabase";

function slugify(input: string) {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .slice(0, 60) || "thread"
  );
}

export async function createThread(locale: string, formData: FormData) {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}`);

  const categorySlug = String(formData.get("category"));
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();

  if (!title || !body) throw new Error("Judul dan isi wajib diisi.");

  const { data: category } = await supabase
    .from("forum_categories")
    .select("id, slug")
    .eq("slug", categorySlug)
    .single();
  if (!category) throw new Error("Kategori tidak ditemukan.");

  const slug = `${slugify(title)}-${Math.random().toString(36).slice(2, 7)}`;

  const { data: thread, error } = await supabase
    .from("forum_threads")
    .insert({
      category_id: category.id,
      author_id: user!.id,
      title,
      slug,
      body
    })
    .select("id")
    .single();

  if (error || !thread) throw new Error(error?.message ?? "Gagal membuat thread.");

  redirect(`/${locale}/thread/${thread.id}`);
}

export async function createReply(locale: string, threadId: string, formData: FormData) {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}`);

  const body = String(formData.get("body") ?? "").trim();
  if (!body) throw new Error("Balasan tidak boleh kosong.");

  const { error } = await supabase.from("forum_posts").insert({
    thread_id: threadId,
    author_id: user!.id,
    body
  });

  if (error) throw new Error(error.message);

  revalidatePath(`/${locale}/thread/${threadId}`);
}

export async function toggleThreadUpvote(locale: string, threadId: string) {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}`);

  const { data: existing } = await supabase
    .from("forum_votes")
    .select("id")
    .eq("voter_id", user!.id)
    .eq("votable_type", "thread")
    .eq("votable_id", threadId)
    .maybeSingle();

  if (existing) {
    const { error: deleteError } = await supabase.from("forum_votes").delete().eq("id", existing.id);
    if (!deleteError) await decrementThreadUpvotes(threadId);
  } else {
    const { error: insertError } = await supabase.from("forum_votes").insert({
      voter_id: user!.id,
      votable_type: "thread",
      votable_id: threadId,
      value: 1
    });
    if (!insertError) await incrementThreadUpvotes(threadId);
  }

  revalidatePath(`/${locale}/thread/${threadId}`);
}

// These call SECURITY DEFINER Postgres functions (see
// supabase/migrations/0002_fix_forum_counters.sql) instead of doing a
// read-then-write UPDATE from the client. Two reasons: (1) forum_threads'
// UPDATE policy only allows the thread's own author, so a plain client-side
// UPDATE from anyone else silently affects 0 rows and the counter never
// moves; (2) a single atomic UPDATE inside the function avoids the
// lost-update race a separate select-then-write would have under
// concurrent votes.
async function incrementThreadUpvotes(threadId: string) {
  const supabase = await getSupabaseServerClient();
  await supabase.rpc("increment_thread_upvotes", { p_thread_id: threadId });
}

async function decrementThreadUpvotes(threadId: string) {
  const supabase = await getSupabaseServerClient();
  await supabase.rpc("decrement_thread_upvotes", { p_thread_id: threadId });
}

export async function toggleThreadBookmark(locale: string, threadId: string) {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}`);

  const { data: existing } = await supabase
    .from("bookmarks")
    .select("id")
    .eq("profile_id", user!.id)
    .eq("votable_type", "thread")
    .eq("target_id", threadId)
    .maybeSingle();

  if (existing) {
    await supabase.from("bookmarks").delete().eq("id", existing.id);
  } else {
    await supabase.from("bookmarks").insert({ profile_id: user!.id, votable_type: "thread", target_id: threadId });
  }

  revalidatePath(`/${locale}/thread/${threadId}`);
}

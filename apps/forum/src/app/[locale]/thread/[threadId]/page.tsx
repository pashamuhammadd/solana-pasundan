import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Button } from "@solana-pasundan/ui";
import { getSupabaseServerClient } from "@/lib/supabase";
import { buildPageMetadata, SITE_URL, MAIN_SITE_URL, jsonLdHtml } from "@/lib/seo";
import { createReply, toggleThreadBookmark, toggleThreadUpvote } from "../../forum-actions";
import type { ForumPost } from "@solana-pasundan/database";

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string; threadId: string }>;
}): Promise<Metadata> {
  const { locale, threadId } = await params;
  const supabase = await getSupabaseServerClient();
  const { data: thread } = await supabase
    .from("forum_threads")
    .select("title, body")
    .eq("id", threadId)
    .maybeSingle();

  if (!thread) {
    return { robots: { index: false, follow: false } };
  }

  const description = thread.body.length > 160 ? `${thread.body.slice(0, 157)}...` : thread.body;

  return buildPageMetadata({
    locale,
    pathWithoutLocale: `/thread/${threadId}`,
    title: thread.title,
    description
  });
}

export default async function ThreadPage({
  params
}: {
  params: Promise<{ locale: string; threadId: string }>;
}) {
  const { locale, threadId } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("thread");

  const supabase = await getSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  const { data: thread } = await supabase.from("forum_threads").select("*").eq("id", threadId).maybeSingle();
  if (!thread) notFound();

  const [{ data: author }, { data: posts }] = await Promise.all([
    supabase.from("profiles").select("username, display_name").eq("id", thread.author_id).single(),
    supabase
      .from("forum_posts")
      .select("*, profiles!forum_posts_author_id_fkey(username, display_name)")
      .eq("thread_id", threadId)
      .order("created_at", { ascending: true })
  ]);

  // DiscussionForumPosting JSON-LD: Google's schema for forum threads —
  // eligible for discussion/forum rich results, and gives crawlers a
  // structured view of author, reply count, and upvote count without
  // having to parse the rendered HTML.
  const threadJsonLd = {
    "@context": "https://schema.org",
    "@type": "DiscussionForumPosting",
    headline: thread.title,
    text: thread.body,
    url: `${SITE_URL}/${locale}/thread/${threadId}`,
    datePublished: thread.created_at,
    dateModified: thread.updated_at,
    interactionStatistic: [
      {
        "@type": "InteractionCounter",
        interactionType: "https://schema.org/LikeAction",
        userInteractionCount: thread.upvote_count
      },
      {
        "@type": "InteractionCounter",
        interactionType: "https://schema.org/CommentAction",
        userInteractionCount: thread.comment_count
      }
    ],
    author: {
      "@type": "Person",
      name: author?.display_name ?? "Builder",
      url: author?.username ? `${MAIN_SITE_URL}/${locale}/builders/${author.username}` : undefined
    }
  };

  return (
    <div>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(threadJsonLd) }}
      />
      <article>
        <h1 className="font-display text-2xl font-semibold">{thread.title}</h1>
        <p className="mt-1 text-sm text-white/40">
          oleh @{author?.username ?? "builder"} · {new Date(thread.created_at).toLocaleDateString(locale)}
        </p>
        <p className="mt-5 whitespace-pre-wrap text-white/80">{thread.body}</p>

        <div className="mt-6 flex items-center gap-3">
          <form action={toggleThreadUpvote.bind(null, locale, threadId)}>
            <Button type="submit" variant="outline" size="sm">
              ▲ {t("upvote")} ({thread.upvote_count})
            </Button>
          </form>
          <form action={toggleThreadBookmark.bind(null, locale, threadId)}>
            <Button type="submit" variant="ghost" size="sm">
              🔖 {t("bookmark")}
            </Button>
          </form>
        </div>
      </article>

      <section className="mt-10 space-y-4 border-t border-ink-muted pt-8">
        <h2 className="text-sm font-semibold text-white/70">
          {thread.comment_count} {t("reply")}
        </h2>

        {(posts ?? []).map((post: ForumPost) => (
          <div key={post.id} className="rounded-xl2 border border-ink-muted bg-ink-surface p-4">
            <p className="text-xs text-white/40">
              @{(post as unknown as { profiles?: { username?: string } }).profiles?.username ?? "builder"} ·{" "}
              {new Date(post.created_at).toLocaleDateString(locale)}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-white/80">{post.body}</p>
          </div>
        ))}

        {user ? (
          <form action={createReply.bind(null, locale, threadId)} className="pt-4">
            <textarea
              name="body"
              required
              rows={4}
              placeholder={t("replyPlaceholder")}
              className="w-full rounded-xl border border-ink-muted bg-ink-surface px-3.5 py-2.5 text-white"
            />
            <Button type="submit" size="sm" className="mt-3">
              {t("submitReply")}
            </Button>
          </form>
        ) : (
          <p className="pt-4 text-sm text-white/50">{t("loginToReply")}</p>
        )}
      </section>
    </div>
  );
}

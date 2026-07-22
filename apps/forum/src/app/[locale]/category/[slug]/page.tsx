import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Button } from "@solana-pasundan/ui";
import { getSupabaseServerClient } from "@/lib/supabase";
import type { ForumThread } from "@solana-pasundan/database";

export default async function CategoryPage({
  params
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const supabase = await getSupabaseServerClient();
  const { data: category } = await supabase.from("forum_categories").select("*").eq("slug", slug).maybeSingle();

  if (!category) {
    notFound();
  }

  const { data: threads } = await supabase
    .from("forum_threads")
    .select("*")
    .eq("category_id", category.id)
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false });

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold">{category.name}</h1>
          {category.description && <p className="mt-1 text-white/60">{category.description}</p>}
        </div>
        <a href={`/${locale}/new-thread?category=${category.slug}`}>
          <Button>Buat Thread</Button>
        </a>
      </div>

      <div className="mt-8 divide-y divide-ink-muted rounded-xl2 border border-ink-muted">
        {(threads ?? []).length === 0 && (
          <p className="p-5 text-white/50">Belum ada thread di kategori ini.</p>
        )}
        {(threads ?? []).map((thread: ForumThread) => (
          <a
            key={thread.id}
            href={`/${locale}/thread/${thread.id}`}
            className="flex items-center justify-between gap-4 p-5 hover:bg-ink-surface transition-colors"
          >
            <div>
              <h2 className="font-semibold text-white">
                {thread.is_pinned && "📌 "}
                {thread.title}
              </h2>
              <p className="mt-1 text-xs text-white/40">
                {thread.upvote_count} upvote · {thread.comment_count} balasan
              </p>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

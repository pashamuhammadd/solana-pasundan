import type { MetadataRoute } from "next";
import { createSupabasePublicClient } from "@solana-pasundan/database";
import { routing } from "@/i18n/routing";
import { SITE_URL } from "@/lib/seo";

function localizedEntries(path: string, priority: number, lastModified?: string): MetadataRoute.Sitemap {
  return routing.locales.map((locale) => ({
    url: `${SITE_URL}/${locale}${path}`,
    lastModified: lastModified ? new Date(lastModified) : undefined,
    changeFrequency: "daily",
    priority
  }));
}

type CategorySitemapRow = { slug: string };
type ThreadSitemapRow = { id: string; updated_at: string };

/** Static home + every category + every (non-deleted-equivalent) thread, in both locales. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createSupabasePublicClient();

  const [{ data: categories }, { data: threads }] = await Promise.all([
    supabase.from("forum_categories").select("slug").limit(500),
    supabase.from("forum_threads").select("id, updated_at").order("created_at", { ascending: false }).limit(5000)
  ]);

  const homeEntries = localizedEntries("", 0.9);

  const categoryEntries = ((categories ?? []) as unknown as CategorySitemapRow[]).flatMap((category) =>
    localizedEntries(`/category/${category.slug}`, 0.7)
  );

  const threadEntries = ((threads ?? []) as unknown as ThreadSitemapRow[]).flatMap((thread) =>
    localizedEntries(`/thread/${thread.id}`, 0.6, thread.updated_at)
  );

  return [...homeEntries, ...categoryEntries, ...threadEntries];
}

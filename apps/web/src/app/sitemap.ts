import type { MetadataRoute } from "next";
import { createSupabasePublicClient } from "@solana-pasundan/database";
import { routing } from "@/i18n/routing";
import { SITE_URL } from "@/lib/seo";

const STATIC_PATHS: { path: string; priority: number }[] = [
  { path: "", priority: 1 },
  { path: "/builders", priority: 0.8 },
  { path: "/showcase", priority: 0.8 },
  { path: "/devlog", priority: 0.5 }
];

function localizedEntries(
  path: string,
  priority: number,
  lastModified?: string
): MetadataRoute.Sitemap {
  return routing.locales.map((locale) => ({
    url: `${SITE_URL}/${locale}${path}`,
    lastModified: lastModified ? new Date(lastModified) : undefined,
    changeFrequency: "weekly",
    priority
  }));
}

type ProfileSitemapRow = { username: string; updated_at: string };
type ShowcaseSitemapRow = { slug: string; updated_at: string; profiles: { username: string } | null };

/**
 * Combines static routes with every public builder profile and showcase
 * project, in both locales. Uses the cookie-free public client (see
 * `createSupabasePublicClient`) since sitemap generation isn't tied to any
 * one visitor's session — it only reads publicly-readable rows.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createSupabasePublicClient();

  const [{ data: profiles }, { data: projects }] = await Promise.all([
    supabase.from("profiles").select("username, updated_at").limit(5000),
    supabase.from("showcase_projects").select("slug, updated_at, profiles(username)").limit(5000)
  ]);

  const staticEntries = STATIC_PATHS.flatMap(({ path, priority }) => localizedEntries(path, priority));

  const profileEntries = ((profiles ?? []) as unknown as ProfileSitemapRow[]).flatMap((profile) =>
    localizedEntries(`/builders/${profile.username}`, 0.6, profile.updated_at)
  );

  const projectEntries = ((projects ?? []) as unknown as ShowcaseSitemapRow[])
    .filter((project) => Boolean(project.profiles?.username))
    .flatMap((project) =>
      localizedEntries(`/showcase/${project.profiles!.username}/${project.slug}`, 0.6, project.updated_at)
    );

  return [...staticEntries, ...profileEntries, ...projectEntries];
}

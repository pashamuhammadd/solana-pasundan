import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Button, ShowcaseCard } from "@solana-pasundan/ui";
import { getSupabaseServerClient } from "@/lib/supabase";
import { buildPageMetadata } from "@/lib/seo";
import type { ShowcaseProject } from "@solana-pasundan/database";

type ShowcaseListItem = ShowcaseProject & {
  author: { username: string; display_name: string } | null;
};

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.showcase" });
  return buildPageMetadata({
    locale,
    pathWithoutLocale: "/showcase",
    title: t("title"),
    description: t("description")
  });
}

export default async function ShowcasePage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("showcase");

  const supabase = await getSupabaseServerClient();
  const { data: projects } = await supabase
    .from("showcase_projects")
    .select("*, author:profiles(username, display_name)")
    .order("created_at", { ascending: false })
    .limit(60);

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 text-sm text-white/60">{t("subtitle")}</p>
        </div>
        <a href={`/${locale}/showcase/new`}>
          <Button>{t("submitCta")}</Button>
        </a>
      </div>

      {!projects || projects.length === 0 ? (
        <p className="mt-10 text-white/50">{t("empty")}</p>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(projects as ShowcaseListItem[]).map((project) =>
            project.author ? (
              <a key={project.id} href={`/${locale}/showcase/${project.author.username}/${project.slug}`}>
                <ShowcaseCard
                  project={{
                    title: project.title,
                    tagline: project.tagline,
                    coverImageUrl: project.cover_image_url,
                    tags: project.tags,
                    authorDisplayName: project.author.display_name,
                    authorUsername: project.author.username
                  }}
                />
              </a>
            ) : null
          )}
        </div>
      )}
    </div>
  );
}

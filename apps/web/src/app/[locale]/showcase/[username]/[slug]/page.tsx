import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Chip } from "@solana-pasundan/ui";
import { getSupabaseServerClient } from "@/lib/supabase";
import { buildPageMetadata, SITE_URL, jsonLdHtml } from "@/lib/seo";

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string; username: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, username, slug } = await params;
  const supabase = await getSupabaseServerClient();
  const { data: author } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .eq("username", username)
    .maybeSingle();

  const project = author
    ? (
        await supabase
          .from("showcase_projects")
          .select("title, tagline")
          .eq("profile_id", author.id)
          .eq("slug", slug)
          .maybeSingle()
      ).data
    : null;

  if (!author || !project) {
    return { robots: { index: false, follow: false } };
  }

  const t = await getTranslations({ locale, namespace: "showcase" });

  return buildPageMetadata({
    locale,
    pathWithoutLocale: `/showcase/${username}/${slug}`,
    title: project.title,
    description: `${project.tagline} — ${t("byBuilder", { name: author.display_name })}`
  });
}

export default async function ShowcaseDetailPage({
  params
}: {
  params: Promise<{ locale: string; username: string; slug: string }>;
}) {
  const { locale, username, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("showcase");

  const supabase = await getSupabaseServerClient();
  const { data: author } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .eq("username", username)
    .maybeSingle();

  if (!author) notFound();

  const { data: project } = await supabase
    .from("showcase_projects")
    .select("*")
    .eq("profile_id", author.id)
    .eq("slug", slug)
    .maybeSingle();

  if (!project) notFound();

  const showcaseJsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.title,
    description: project.description || project.tagline,
    url: `${SITE_URL}/${locale}/showcase/${username}/${slug}`,
    image: project.cover_image_url ?? undefined,
    dateCreated: project.created_at,
    dateModified: project.updated_at,
    keywords: project.tags?.length ? project.tags.join(", ") : undefined,
    author: {
      "@type": "Person",
      name: author.display_name,
      url: `${SITE_URL}/${locale}/builders/${author.username}`
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(showcaseJsonLd) }}
      />
      {project.cover_image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={project.cover_image_url}
          alt={project.title}
          className="aspect-video w-full rounded-xl2 border border-ink-muted object-cover"
        />
      )}

      <h1 className="mt-6 font-display text-3xl font-semibold">{project.title}</h1>
      <p className="mt-2 text-white/60">{project.tagline}</p>

      <a
        href={`/${locale}/builders/${author.username}`}
        className="mt-4 inline-flex items-center gap-2 text-sm text-white/50 transition-colors hover:text-white"
      >
        {t("byBuilder", { name: author.display_name })}
      </a>

      {project.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {project.tags.map((tag: string) => (
            <Chip key={tag}>{tag}</Chip>
          ))}
        </div>
      )}

      <p className="mt-8 whitespace-pre-wrap text-white/80">{project.description}</p>

      <div className="mt-8 flex flex-wrap gap-3">
        {project.project_url && (
          <a
            href={project.project_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center rounded-xl bg-brand-gradient px-5 py-2.5 text-sm font-semibold text-ink transition-opacity hover:opacity-90"
          >
            {t("visitProject")}
          </a>
        )}
        {project.repo_url && (
          <a
            href={project.repo_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center rounded-xl border border-brand-blue px-5 py-2.5 text-sm font-semibold text-brand-blue transition-colors hover:bg-brand-blue/10"
          >
            {t("viewRepo")}
          </a>
        )}
      </div>
    </div>
  );
}

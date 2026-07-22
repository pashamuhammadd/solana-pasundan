import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { getSupabaseServerClient } from "@/lib/supabase";
import { buildPageMetadata } from "@/lib/seo";
import { ShowcaseForm } from "./showcase-form";

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.showcaseNew" });
  // Gated form page (redirects anonymous visitors away) — noindex avoids a
  // bare, non-representative "submit a project" page competing in search
  // against the actual showcase listing/detail pages.
  return buildPageMetadata({
    locale,
    pathWithoutLocale: "/showcase/new",
    title: t("title"),
    description: t("title"),
    noIndex: true
  });
}

export default async function NewShowcasePage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("showcase.form");

  const supabase = await getSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}`);
  }

  const labels = {
    title: t("title"),
    tagline: t("tagline"),
    description: t("description"),
    projectUrl: t("projectUrl"),
    repoUrl: t("repoUrl"),
    coverImageUrl: t("coverImageUrl"),
    tags: t("tags"),
    submit: t("submit")
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-2xl font-semibold">{t("heading")}</h1>
      <ShowcaseForm locale={locale} labels={labels} />
    </div>
  );
}

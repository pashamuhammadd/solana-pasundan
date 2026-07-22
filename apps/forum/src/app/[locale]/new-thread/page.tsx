import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { Button } from "@solana-pasundan/ui";
import { getSupabaseServerClient } from "@/lib/supabase";
import { buildPageMetadata } from "@/lib/seo";
import { createThread } from "../forum-actions";

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.newThread" });
  return buildPageMetadata({
    locale,
    pathWithoutLocale: "/new-thread",
    title: t("title"),
    description: t("title"),
    noIndex: true
  });
}

export default async function NewThreadPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string }>;
}) {
  const { locale } = await params;
  const { category } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("newThread");

  const supabase = await getSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}`);

  const { data: categories } = await supabase
    .from("forum_categories")
    .select("slug, name")
    .order("sort_order", { ascending: true });

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-display text-2xl font-semibold">{t("title")}</h1>

      <form action={createThread.bind(null, locale)} className="mt-8 space-y-5">
        <label className="block">
          <span className="mb-1.5 block text-sm text-white/70">{t("category")}</span>
          <select name="category" defaultValue={category} required className="w-full rounded-xl border border-ink-muted bg-ink-surface px-3.5 py-2.5 text-white">
            {(categories ?? []).map((cat: { slug: string; name: string }) => (
              <option key={cat.slug} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm text-white/70">{t("threadTitle")}</span>
          <input
            name="title"
            required
            minLength={3}
            maxLength={180}
            className="w-full rounded-xl border border-ink-muted bg-ink-surface px-3.5 py-2.5 text-white"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm text-white/70">{t("body")}</span>
          <textarea
            name="body"
            required
            rows={8}
            className="w-full rounded-xl border border-ink-muted bg-ink-surface px-3.5 py-2.5 text-white"
          />
        </label>

        <Button type="submit" className="w-full">
          {t("submit")}
        </Button>
      </form>
    </div>
  );
}

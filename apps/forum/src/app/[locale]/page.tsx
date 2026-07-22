import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSupabaseServerClient } from "@/lib/supabase";
import { buildPageMetadata } from "@/lib/seo";
import type { ForumCategory } from "@solana-pasundan/database";

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const tMeta = await getTranslations({ locale, namespace: "meta.categories" });
  return buildPageMetadata({
    locale,
    pathWithoutLocale: "",
    title: tMeta("title"),
    description: tMeta("description")
  });
}

export default async function CategoriesPage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("categories");

  const supabase = await getSupabaseServerClient();
  const { data: categories } = await supabase
    .from("forum_categories")
    .select("*")
    .order("sort_order", { ascending: true });

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold">{t("title")}</h1>
      <p className="mt-2 text-white/60">{t("subtitle")}</p>

      <div className="mt-8 divide-y divide-ink-muted rounded-xl2 border border-ink-muted">
        {(categories ?? []).map((category: ForumCategory) => (
          <a
            key={category.id}
            href={`/${locale}/category/${category.slug}`}
            className="flex items-center justify-between gap-4 p-5 hover:bg-ink-surface transition-colors"
          >
            <div>
              <h2 className="font-semibold text-white">{category.name}</h2>
              {category.description && <p className="mt-1 text-sm text-white/50">{category.description}</p>}
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

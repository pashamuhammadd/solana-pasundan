import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { ProfileCard } from "@solana-pasundan/ui";
import { getSupabaseServerClient } from "@/lib/supabase";
import { buildPageMetadata } from "@/lib/seo";
import type { Profile, RoleCategory } from "@solana-pasundan/database";

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.builders" });
  return buildPageMetadata({
    locale,
    pathWithoutLocale: "/builders",
    title: t("title"),
    description: t("description")
  });
}

const ROLE_OPTIONS: RoleCategory[] = [
  "developer",
  "designer",
  "animator",
  "content_creator",
  "founder",
  "investor",
  "student",
  "other"
];

/** Strip characters that would break PostgREST's `.or()` filter syntax. */
function sanitizeSearchTerm(value: string) {
  return value.replace(/[%,()]/g, "").trim().slice(0, 60);
}

export default async function BuildersPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; role?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("builders");

  const { q: rawQ, role: rawRole } = await searchParams;
  const q = rawQ ? sanitizeSearchTerm(rawQ) : "";
  const role = ROLE_OPTIONS.includes(rawRole as RoleCategory) ? (rawRole as RoleCategory) : "";

  const supabase = await getSupabaseServerClient();
  let query = supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(60);

  if (role) query = query.eq("role_category", role);
  if (q) {
    query = query.or(`username.ilike.%${q}%,display_name.ilike.%${q}%,skill_tags.cs.{${q}}`);
  }

  const { data: profiles } = await query;

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-2xl font-semibold">{t("title")}</h1>
      <p className="mt-2 text-sm text-white/60">{t("subtitle")}</p>

      <form method="get" className="mt-8 flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder={t("searchPlaceholder")}
          className="flex-1 rounded-xl border border-ink-muted bg-ink-surface px-4 py-2.5 text-sm text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-brand-blue"
        />
        <select
          name="role"
          defaultValue={role}
          className="rounded-xl border border-ink-muted bg-ink-surface px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-brand-blue sm:w-56"
        >
          <option value="">{t("roleAll")}</option>
          {ROLE_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {t(`role.${opt}`)}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-xl bg-brand-gradient px-5 py-2.5 text-sm font-semibold text-ink transition-opacity hover:opacity-90"
        >
          {t("searchButton")}
        </button>
      </form>

      {!profiles || profiles.length === 0 ? (
        <p className="mt-10 text-white/50">{q || role ? t("noResults") : t("empty")}</p>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {profiles.map((profile: Profile) => (
            <a key={profile.id} href={`/${locale}/builders/${profile.username}`}>
              <ProfileCard
                profile={{
                  username: profile.username,
                  displayName: profile.display_name,
                  bio: profile.bio,
                  avatarUrl: profile.avatar_url,
                  roleCategory: profile.role_category,
                  skillTags: profile.skill_tags,
                  walletVerified: Boolean(profile.wallet_verified_at)
                }}
              />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

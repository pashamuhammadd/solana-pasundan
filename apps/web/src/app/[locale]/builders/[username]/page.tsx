import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Chip, RoleBadge, BadgeList } from "@solana-pasundan/ui";
import { getSupabaseServerClient } from "@/lib/supabase";
import { buildPageMetadata, SITE_URL, jsonLdHtml } from "@/lib/seo";

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string; username: string }>;
}): Promise<Metadata> {
  const { locale, username } = await params;
  const supabase = await getSupabaseServerClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, username, bio, role_category")
    .eq("username", username)
    .maybeSingle();

  if (!profile) {
    // Let the page component's own notFound() render the 404 — metadata
    // just needs to not throw and not claim a real page exists here.
    return { robots: { index: false, follow: false } };
  }

  const t = await getTranslations({ locale, namespace: "meta.builderProfile" });
  const title = `${profile.display_name} (@${profile.username})`;
  const description = profile.bio?.trim() ? profile.bio : `${profile.display_name} — ${t("titleSuffix")}`;

  return buildPageMetadata({
    locale,
    pathWithoutLocale: `/builders/${username}`,
    title,
    description
  });
}

export default async function BuilderProfilePage({
  params
}: {
  params: Promise<{ locale: string; username: string }>;
}) {
  const { locale, username } = await params;
  setRequestLocale(locale);

  const supabase = await getSupabaseServerClient();
  const { data: profile } = await supabase.from("profiles").select("*").eq("username", username).maybeSingle();

  if (!profile) {
    notFound();
  }

  const { data: badgeRows } = await supabase
    .from("profile_badges")
    .select("badges(slug, name, description)")
    .eq("profile_id", profile.id);

  // supabase-js's type-level parser can't know from a plain select string
  // that profile_badges -> badges is many-to-one (that info only comes from
  // a full generated Database type, which this project intentionally
  // doesn't wire in — see packages/database/src/client-server.ts), so it
  // infers `badges` as an array even though PostgREST actually returns a
  // single object here. Cast through `unknown` to the real runtime shape
  // rather than fighting the inferred type — same pattern already used in
  // apps/forum's thread page for the same class of issue.
  type BadgeRow = { badges: { slug: string; name: string; description: string | null } | null };

  const badges = ((badgeRows ?? []) as unknown as BadgeRow[])
    .map((row) => row.badges)
    .filter((badge): badge is { slug: string; name: string; description: string | null } => Boolean(badge));

  const profileJsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    dateCreated: profile.created_at,
    dateModified: profile.updated_at,
    mainEntity: {
      "@type": "Person",
      name: profile.display_name,
      alternateName: profile.username,
      description: profile.bio ?? undefined,
      image: profile.avatar_url ?? undefined,
      url: `${SITE_URL}/${locale}/builders/${profile.username}`,
      sameAs: [profile.github_url, profile.twitter_url, profile.website_url, profile.portfolio_url].filter(
        (url): url is string => Boolean(url)
      )
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(profileJsonLd) }}
      />
      <div className="flex items-center gap-4">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full bg-brand-gradient">
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatar_url} alt={profile.display_name} className="h-full w-full object-cover" />
          ) : null}
        </div>
        <div>
          <h1 className="font-display text-2xl font-semibold">{profile.display_name}</h1>
          <p className="text-white/50">@{profile.username}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <RoleBadge role={profile.role_category} />
        {profile.skill_tags.map((tag: string) => (
          <Chip key={tag}>{tag}</Chip>
        ))}
      </div>

      {badges.length > 0 && (
        <div className="mt-4">
          <BadgeList badges={badges} />
        </div>
      )}

      {profile.bio && <p className="mt-6 text-white/70">{profile.bio}</p>}

      <dl className="mt-8 space-y-2 text-sm">
        {profile.portfolio_url && <ProfileLink label="Portfolio" href={profile.portfolio_url} />}
        {profile.github_url && <ProfileLink label="GitHub" href={profile.github_url} />}
        {profile.twitter_url && <ProfileLink label="X / Twitter" href={profile.twitter_url} />}
        {profile.website_url && <ProfileLink label="Website" href={profile.website_url} />}
      </dl>

      {profile.primary_wallet_address && (
        <p className="mt-8 text-xs text-white/40">
          Wallet: {profile.primary_wallet_address.slice(0, 4)}...
          {profile.primary_wallet_address.slice(-4)}
          {profile.wallet_verified_at && " · terverifikasi"}
        </p>
      )}
    </div>
  );
}

function ProfileLink({ label, href }: { label: string; href: string }) {
  return (
    <div className="flex items-center gap-2">
      <dt className="w-20 shrink-0 text-white/40">{label}</dt>
      <dd>
        <a href={href} target="_blank" rel="noreferrer" className="text-brand-blue hover:underline">
          {href}
        </a>
      </dd>
    </div>
  );
}

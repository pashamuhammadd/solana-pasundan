import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Chip, RoleBadge, BadgeList } from "@solana-pasundan/ui";
import { getSupabaseServerClient } from "@/lib/supabase";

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

  type BadgeRow = { badges: { slug: string; name: string; description: string | null } | null };

  const badges = ((badgeRows ?? []) as unknown as BadgeRow[])
    .map((row) => row.badges)
    .filter((badge): badge is { slug: string; name: string; description: string | null } => Boolean(badge));

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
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

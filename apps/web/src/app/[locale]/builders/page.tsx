import { setRequestLocale } from "next-intl/server";
import { ProfileCard } from "@solana-pasundan/ui";
import { getSupabaseServerClient } from "@/lib/supabase";
import type { Profile } from "@solana-pasundan/database";

export default async function BuildersPage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await getSupabaseServerClient();
  const { data: profiles } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(60);

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-2xl font-semibold">Builder Directory</h1>
      <p className="mt-2 text-sm text-white/60">
        Developer, designer, animator, dan kreator yang membangun bersama Solana Pasundan.
      </p>

      {!profiles || profiles.length === 0 ? (
        <p className="mt-10 text-white/50">Belum ada builder terdaftar. Jadilah yang pertama!</p>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {profiles!.map((profile: Profile) => (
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

import { Chip, RoleBadge } from "./Chip";

export interface ProfileCardData {
  username: string;
  displayName: string;
  bio?: string | null;
  avatarUrl?: string | null;
  roleCategory: string;
  skillTags: string[];
  walletVerified?: boolean;
}

export function ProfileCard({ profile }: { profile: ProfileCardData }) {
  return (
    <div className="rounded-xl2 border border-ink-muted bg-ink-surface p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-glow-purple">
      <div className="flex items-start gap-4">
        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-brand-gradient">
          {profile.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatarUrl} alt={profile.displayName} className="h-full w-full object-cover" />
          ) : null}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-semibold text-white">{profile.displayName}</h3>
            {profile.walletVerified && (
              <span title="Wallet terverifikasi" className="text-brand-teal">
                ●
              </span>
            )}
          </div>
          <p className="truncate text-sm text-white/50">@{profile.username}</p>
        </div>
      </div>

      {profile.bio && <p className="mt-3 line-clamp-2 text-sm text-white/70">{profile.bio}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <RoleBadge role={profile.roleCategory} />
        {profile.skillTags.slice(0, 4).map((tag) => (
          <Chip key={tag}>{tag}</Chip>
        ))}
      </div>
    </div>
  );
}

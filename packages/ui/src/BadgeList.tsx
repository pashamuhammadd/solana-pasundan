export interface BadgeListItem {
  slug: string;
  name: string;
  description?: string | null;
}

/**
 * Renders earned badges (profiles.badges via profile_badges — see
 * supabase/migrations/0005_badge_auto_award.sql). Icon-less for now: badges
 * are shown as small gradient-bordered pills with the badge name, `title`
 * carries the description as a native tooltip until real icon assets exist.
 */
export function BadgeList({ badges }: { badges: BadgeListItem[] }) {
  if (badges.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {badges.map((badge) => (
        <span
          key={badge.slug}
          title={badge.description ?? undefined}
          className="inline-flex items-center gap-1.5 rounded-full border border-brand-teal/40 bg-brand-teal/10 px-3 py-1 text-xs font-medium text-brand-teal"
        >
          🏅 {badge.name}
        </span>
      ))}
    </div>
  );
}

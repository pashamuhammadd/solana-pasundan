import { Chip } from "./Chip";

export interface ShowcaseCardData {
  title: string;
  tagline: string;
  coverImageUrl?: string | null;
  tags: string[];
  authorDisplayName: string;
  authorUsername: string;
}

export function ShowcaseCard({ project }: { project: ShowcaseCardData }) {
  return (
    <div className="overflow-hidden rounded-xl2 border border-ink-muted bg-ink-surface transition-all duration-300 hover:-translate-y-1 hover:shadow-glow-purple">
      <div className="aspect-video w-full overflow-hidden bg-brand-gradient">
        {project.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={project.coverImageUrl} alt={project.title} className="h-full w-full object-cover" />
        ) : null}
      </div>
      <div className="p-5">
        <h3 className="font-semibold text-white">{project.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-white/60">{project.tagline}</p>
        <p className="mt-3 text-xs text-white/40">@{project.authorUsername}</p>
        {project.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {project.tags.slice(0, 4).map((tag) => (
              <Chip key={tag}>{tag}</Chip>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

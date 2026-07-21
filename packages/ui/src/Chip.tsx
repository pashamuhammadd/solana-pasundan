import clsx from "clsx";
import type { HTMLAttributes } from "react";

export function Chip({ className, children, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full border border-ink-muted bg-ink-surface px-3 py-1 text-xs font-medium text-white/80",
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

const roleLabels: Record<string, string> = {
  developer: "Developer",
  designer: "Designer",
  animator: "Animator",
  content_creator: "Content Creator",
  founder: "Founder",
  investor: "Investor",
  student: "Student",
  other: "Builder"
};

export function RoleBadge({ role, className }: { role: string; className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full bg-brand-gradient px-3 py-1 text-xs font-semibold text-ink",
        className
      )}
    >
      {roleLabels[role] ?? role}
    </span>
  );
}

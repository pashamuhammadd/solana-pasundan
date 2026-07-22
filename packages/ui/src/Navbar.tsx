import type { ReactNode } from "react";
import { Logo, Wordmark } from "./Logo";

export interface NavLink {
  href: string;
  label: string;
}

export function Navbar({
  homeHref = "/",
  links,
  actions
}: {
  homeHref?: string;
  links: NavLink[];
  actions?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-ink-muted bg-ink/80 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <a href={homeHref} className="flex items-center gap-2">
          <Logo className="h-8 w-8 object-contain" />
          <Wordmark className="hidden text-sm sm:inline" />
        </a>

        <ul className="hidden items-center gap-6 text-sm text-white/70 md:flex">
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="hover:text-white transition-colors">
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3">{actions}</div>
      </nav>
    </header>
  );
}

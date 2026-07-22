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
        <a href={homeHref} className="flex items-center gap-2 transition-transform duration-200 hover:scale-105">
          <Logo className="h-8 w-8 object-contain" />
          <Wordmark className="hidden text-sm sm:inline" />
        </a>

        <ul className="hidden items-center gap-6 text-sm text-white/70 md:flex">
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="group relative inline-block py-1 transition-colors hover:text-white">
                {link.label}
                <span className="absolute inset-x-0 -bottom-0.5 h-0.5 origin-left scale-x-0 bg-brand-gradient transition-transform duration-300 ease-out group-hover:scale-x-100" />
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3">{actions}</div>
      </nav>
    </header>
  );
}

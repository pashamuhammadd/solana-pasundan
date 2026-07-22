import { Wordmark } from "./Logo";

export interface FooterLink {
  href: string;
  label: string;
}

export interface FooterSocial {
  href: string;
  label: string;
}

export function Footer({
  tagline,
  quickLinks,
  socials = [],
  bottomText
}: {
  tagline: string;
  quickLinks: FooterLink[];
  socials?: FooterSocial[];
  bottomText: string;
}) {
  return (
    <footer className="border-t border-ink-muted bg-ink-surface/30">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-3">
          <div>
            <Wordmark className="text-base" />
            <p className="mt-3 max-w-xs text-sm text-white/50">{tagline}</p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white/40">Links</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className="text-white/60 transition-colors hover:text-white">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {socials.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white/40">Connect</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {socials.map((social) => (
                  <a
                    key={social.href}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-ink-muted px-3 py-1.5 text-sm text-white/60 transition-all hover:-translate-y-0.5 hover:border-brand-blue hover:text-white"
                  >
                    {social.label}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-10 border-t border-ink-muted pt-6 text-center text-xs text-white/40">{bottomText}</div>
      </div>
    </footer>
  );
}

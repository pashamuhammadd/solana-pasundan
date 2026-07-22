import type { Metadata } from "next";
import { routing } from "@/i18n/routing";

export const SITE_NAME = "Forum Solana Pasundan";
export const SITE_URL = (process.env.NEXT_PUBLIC_FORUM_URL ?? "https://forum.solanapasundan.fun").replace(
  /\/$/,
  ""
);
export const MAIN_SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://solanapasundan.fun").replace(/\/$/, "");

const OG_LOCALE: Record<string, string> = { id: "id_ID", en: "en_US" };

export function buildLanguageAlternates(pathWithoutLocale: string) {
  const languages: Record<string, string> = {};
  for (const locale of routing.locales) {
    languages[locale] = `${SITE_URL}/${locale}${pathWithoutLocale}`;
  }
  languages["x-default"] = `${SITE_URL}/${routing.defaultLocale}${pathWithoutLocale}`;
  return languages;
}

/** Mirrors apps/web/src/lib/seo.ts's helper — see that file for the full rationale. */
export function buildPageMetadata({
  locale,
  pathWithoutLocale,
  title,
  description,
  noIndex = false
}: {
  locale: string;
  pathWithoutLocale: string;
  title: string;
  description: string;
  noIndex?: boolean;
}): Metadata {
  const canonical = `${SITE_URL}/${locale}${pathWithoutLocale}`;

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: buildLanguageAlternates(pathWithoutLocale)
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      locale: OG_LOCALE[locale] ?? "id_ID",
      type: "website"
    },
    twitter: {
      card: "summary_large_image",
      title,
      description
    },
    robots: noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true, googleBot: { index: true, follow: true } }
  };
}

/**
 * Safely serializes a JSON-LD object for a `dangerouslySetInnerHTML`
 * script tag — see the identical helper in apps/web/src/lib/seo.ts for the
 * full rationale (thread bodies are user-generated content, and could
 * contain a literal "</script>" that would otherwise break out of the tag).
 */
export function jsonLdHtml(data: Record<string, unknown>) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

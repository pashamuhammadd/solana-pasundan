import type { Metadata } from "next";
import { routing } from "@/i18n/routing";

export const SITE_NAME = "Solana Pasundan";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://solanapasundan.fun").replace(/\/$/, "");

const OG_LOCALE: Record<string, string> = { id: "id_ID", en: "en_US" };

/**
 * hreflang alternates for a given path (without the `/id`/`/en` prefix,
 * e.g. "", "/builders", "/showcase/foo/bar"). `x-default` points at the
 * default locale (id) per Google's guidance for sites without
 * geo/IP-based redirect — avoids duplicate-content ambiguity between the
 * two locale trees.
 */
export function buildLanguageAlternates(pathWithoutLocale: string) {
  const languages: Record<string, string> = {};
  for (const locale of routing.locales) {
    languages[locale] = `${SITE_URL}/${locale}${pathWithoutLocale}`;
  }
  languages["x-default"] = `${SITE_URL}/${routing.defaultLocale}${pathWithoutLocale}`;
  return languages;
}

/**
 * Builds a full per-page Metadata object. Pages call this from their own
 * `generateMetadata` and just supply title/description/path — canonical
 * URL, hreflang alternates, OpenGraph, and Twitter card fields are derived
 * consistently from those three inputs so no page has to repeat the
 * boilerplate (or risk drifting from the others).
 *
 * `title` should be the bare page title (e.g. "Builder Directory") — the
 * " · Solana Pasundan" suffix is applied automatically by the root
 * layout's `title.template`, so don't add it here.
 */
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
 * Safely serializes a JSON-LD object for a `<script type="application/ld+json"
 * dangerouslySetInnerHTML={{ __html: jsonLdHtml(data) }} />` tag.
 *
 * Several JSON-LD objects on this site embed user-generated content
 * (profile bios, showcase descriptions, forum thread bodies). Plain
 * `JSON.stringify` doesn't escape "<", so content containing the literal
 * string "</script>" would prematurely close the script tag and break out
 * into the surrounding HTML. Escaping "<" to its unicode form neutralizes
 * that without changing the parsed JSON value.
 */
export function jsonLdHtml(data: Record<string, unknown>) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

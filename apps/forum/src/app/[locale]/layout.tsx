import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Navbar, Button, Footer } from "@solana-pasundan/ui";
import { routing } from "@/i18n/routing";
import { poppins, displayFont } from "@/fonts";
import { getSupabaseServerClient } from "@/lib/supabase";
import { SITE_NAME, SITE_URL, buildLanguageAlternates } from "@/lib/seo";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

// `Record<"id" | "en", string>` (not `Record<string, string>`): this
// project's `noUncheckedIndexedAccess` tsconfig flag types every access
// into a string-keyed Record as possibly `undefined`, even a literal `.id`
// access. Keying on the exact locale union avoids that, as long as the
// index expression is cast to the union (see `locale as "id" | "en"`).
const DEFAULT_TITLE: Record<"id" | "en", string> = {
  id: "Forum Solana Pasundan — Diskusi Teknis & Kolaborasi Builder",
  en: "Solana Pasundan Forum — Technical Discussion & Builder Collaboration"
};
const DEFAULT_DESCRIPTION: Record<"id" | "en", string> = {
  id: "Diskusi teknis, showcase proyek, dan kolaborasi builder Solana Pasundan — komunitas independen ekosistem Solana di Pasundan & Indonesia.",
  en: "Technical discussion, project showcases, and collaboration for Solana Pasundan builders — an independent community for the Solana ecosystem in Pasundan & Indonesia."
};

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const localeKey = locale as "id" | "en";
  const title = DEFAULT_TITLE[localeKey] ?? DEFAULT_TITLE.id;
  const description = DEFAULT_DESCRIPTION[localeKey] ?? DEFAULT_DESCRIPTION.id;
  const canonical = `${SITE_URL}/${locale}`;
  const ogLocale: Record<string, string> = { id: "id_ID", en: "en_US" };

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: title,
      template: `%s · ${SITE_NAME}`
    },
    description,
    icons: { icon: "/favicon.svg", apple: "/logo.png" },
    alternates: {
      canonical,
      languages: buildLanguageAlternates("")
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      locale: ogLocale[locale] ?? "id_ID",
      type: "website"
    },
    twitter: {
      card: "summary_large_image",
      title,
      description
    },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true } }
  };
}

export default async function LocaleLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) {
    notFound();
  }
  setRequestLocale(locale);

  const [t, tFooter] = await Promise.all([getTranslations("nav"), getTranslations("footer")]);
  const supabase = await getSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  const profile = user
    ? (await supabase.from("profiles").select("username").eq("id", user.id).maybeSingle()).data
    : null;

  const mainSiteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://solanapasundan.fun";

  const SOCIAL_ENV_VARS: { envVar: string; label: string }[] = [
    { envVar: "NEXT_PUBLIC_TWITTER_URL", label: "X / Twitter" },
    { envVar: "NEXT_PUBLIC_GITHUB_URL", label: "GitHub" },
    { envVar: "NEXT_PUBLIC_DISCORD_URL", label: "Discord" }
  ];
  const socials = SOCIAL_ENV_VARS.map((s) => ({ href: process.env[s.envVar], label: s.label })).filter(
    (s): s is { href: string; label: string } => Boolean(s.href)
  );

  return (
    <html lang={locale} className="dark">
      <body className={`${poppins.variable} ${displayFont.variable} font-sans`}>
        <NextIntlClientProvider>
          <Navbar
            homeHref={`/${locale}`}
            links={[{ href: mainSiteUrl, label: t("mainSite") }]}
            actions={
              user ? (
                <span className="rounded-lg border border-ink-muted px-3 py-1.5 text-sm text-white/70">
                  @{profile?.username ?? "builder"}
                </span>
              ) : (
                <a href={mainSiteUrl}>
                  <Button size="sm" variant="outline">
                    {t("login")}
                  </Button>
                </a>
              )
            }
          />
          <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">{children}</main>
          <Footer
            tagline={tFooter("tagline")}
            quickLinks={[
              { href: `${mainSiteUrl}/${locale}/builders`, label: tFooter("builders") },
              { href: `${mainSiteUrl}/${locale}/showcase`, label: tFooter("showcase") },
              { href: `${mainSiteUrl}/${locale}/devlog`, label: tFooter("devlog") }
            ]}
            socials={socials}
            bottomText={tFooter("bottomText", { year: new Date().getFullYear() })}
          />
        </NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  );
}

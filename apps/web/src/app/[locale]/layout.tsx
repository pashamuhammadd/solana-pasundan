import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Navbar, Footer } from "@solana-pasundan/ui";
import { routing } from "@/i18n/routing";
import { poppins, displayFont } from "@/fonts";
import { getSupabaseServerClient } from "@/lib/supabase";
import { AuthNav } from "@/components/AuthNav";
import { SITE_NAME, SITE_URL, buildLanguageAlternates, jsonLdHtml } from "@/lib/seo";
import { Providers } from "./providers";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/**
 * Site-wide metadata defaults, inherited by every route unless a page
 * overrides a given field in its own `generateMetadata`. `title.template`
 * means child pages only need to set a bare title (e.g. "Builder
 * Directory") — the " · Solana Pasundan" suffix is applied automatically.
 */
export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const ogLocale: Record<string, string> = { id: "id_ID", en: "en_US" };
  const canonical = `${SITE_URL}/${locale}`;

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: t("defaultTitle"),
      template: `%s · ${SITE_NAME}`
    },
    description: t("defaultDescription"),
    applicationName: SITE_NAME,
    icons: { icon: "/favicon.svg", apple: "/logo.png" },
    alternates: {
      canonical,
      languages: buildLanguageAlternates("")
    },
    openGraph: {
      title: t("defaultTitle"),
      description: t("defaultDescription"),
      url: canonical,
      siteName: SITE_NAME,
      locale: ogLocale[locale] ?? "id_ID",
      type: "website"
    },
    twitter: {
      card: "summary_large_image",
      title: t("defaultTitle"),
      description: t("defaultDescription")
    },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
    verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
      ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
      : undefined
  };
}

const SOCIALS: { envVar: string; label: string }[] = [
  { envVar: "NEXT_PUBLIC_TWITTER_URL", label: "X / Twitter" },
  { envVar: "NEXT_PUBLIC_GITHUB_URL", label: "GitHub" },
  { envVar: "NEXT_PUBLIC_DISCORD_URL", label: "Discord" }
];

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

  const [t, tAuth, tFooter] = await Promise.all([
    getTranslations("nav"),
    getTranslations("auth"),
    getTranslations("footer")
  ]);

  const supabase = await getSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  const profile = user
    ? (
        await supabase
          .from("profiles")
          .select("username, primary_wallet_address")
          .eq("id", user.id)
          .maybeSingle()
      ).data
    : null;

  const authLabels = {
    modalTitle: tAuth("modalTitle"),
    linkWalletTitle: tAuth("linkWalletTitle"),
    connectWallet: tAuth("connectWallet"),
    or: tAuth("or"),
    username: tAuth("username"),
    password: tAuth("password"),
    loginSubmit: tAuth("loginSubmit"),
    noAccount: tAuth("noAccount"),
    registerLink: tAuth("registerLink"),
    close: tAuth("close"),
    loginCta: t("login"),
    logout: t("logout")
  };

  const socials = SOCIALS.map((s) => ({ href: process.env[s.envVar], label: s.label })).filter(
    (s): s is { href: string; label: string } => Boolean(s.href)
  );

  // Organization JSON-LD, rendered site-wide so every indexed page carries
  // it (helps Google associate the site with an entity + logo for the
  // Knowledge Panel / rich results, and feeds `sameAs` from whichever
  // social links are configured).
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    sameAs: socials.map((s) => s.href)
  };

  return (
    <html lang={locale} className="dark">
      <body className={`${poppins.variable} ${displayFont.variable} font-sans`}>
        <script
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: jsonLdHtml(organizationJsonLd) }}
        />
        <NextIntlClientProvider>
          <Providers>
            <Navbar
              homeHref={`/${locale}`}
              links={[
                { href: `/${locale}#about`, label: t("about") },
                { href: `/${locale}/builders`, label: t("builders") },
                { href: `/${locale}/showcase`, label: t("showcase") },
                { href: `/${locale}/devlog`, label: t("devlog") },
                { href: `/${locale}#events`, label: t("events") },
                { href: process.env.NEXT_PUBLIC_FORUM_URL ?? "/forum", label: t("forum") }
              ]}
              actions={
                <AuthNav
                  username={profile?.username ?? null}
                  walletLinked={Boolean(profile?.primary_wallet_address)}
                  labels={authLabels}
                />
              }
            />
            <main>{children}</main>
            <Footer
              tagline={tFooter("tagline")}
              quickLinks={[
                { href: `/${locale}/builders`, label: t("builders") },
                { href: `/${locale}/showcase`, label: t("showcase") },
                { href: `/${locale}/devlog`, label: t("devlog") },
                { href: process.env.NEXT_PUBLIC_FORUM_URL ?? "/forum", label: t("forum") }
              ]}
              socials={socials}
              bottomText={tFooter("bottomText", { year: new Date().getFullYear() })}
            />
          </Providers>
        </NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  );
}

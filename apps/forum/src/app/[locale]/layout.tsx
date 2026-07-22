import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Navbar, Button, Footer } from "@solana-pasundan/ui";
import { routing } from "@/i18n/routing";
import { poppins, displayFont } from "@/fonts";
import { getSupabaseServerClient } from "@/lib/supabase";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  title: "Forum — Solana Pasundan",
  description: "Diskusi teknis, showcase proyek, dan kolaborasi builder Solana Pasundan.",
  icons: { icon: "/favicon.svg", apple: "/logo.png" }
};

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

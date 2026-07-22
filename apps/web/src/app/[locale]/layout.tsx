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
import { Providers } from "./providers";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Solana Pasundan",
    description:
      "Komunitas builder Solana untuk Pasundan & Indonesia — belajar, membangun, dan berkolaborasi di ekosistem Solana.",
    icons: { icon: "/favicon.svg", apple: "/logo.png" }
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

  return (
    <html lang={locale} className="dark">
      <body className={`${poppins.variable} ${displayFont.variable} font-sans`}>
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

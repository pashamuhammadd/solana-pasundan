import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Navbar, Button, Wordmark } from "@solana-pasundan/ui";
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

  const t = await getTranslations("nav");
  const supabase = await getSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  const profile = user
    ? (await supabase.from("profiles").select("username").eq("id", user.id).maybeSingle()).data
    : null;

  const mainSiteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://solanapasundan.fun";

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
          <footer className="border-t border-ink-muted py-8 text-center text-sm text-white/40">
            <Wordmark />
          </footer>
        </NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  );
}

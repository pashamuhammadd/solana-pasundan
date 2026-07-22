import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Navbar } from "@solana-pasundan/ui";
import { routing } from "@/i18n/routing";
import { poppins, displayFont } from "@/fonts";
import { AuthWalletButton } from "@/components/AuthWalletButton";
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
              actions={<AuthWalletButton />}
            />
            <main>{children}</main>
          </Providers>
        </NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  );
}

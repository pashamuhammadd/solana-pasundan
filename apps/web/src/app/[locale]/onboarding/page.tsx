import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { getSupabaseServerClient } from "@/lib/supabase";
import { buildPageMetadata } from "@/lib/seo";
import { OnboardingForm } from "./onboarding-form";

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.onboarding" });
  // Post-login, account-gated page — never meant to be a public search
  // result.
  return buildPageMetadata({
    locale,
    pathWithoutLocale: "/onboarding",
    title: t("title"),
    description: t("title"),
    noIndex: true
  });
}

export default async function OnboardingPage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("onboarding");

  const supabase = await getSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}`);
  }

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();

  const labels = {
    username: t("username"),
    displayName: t("displayName"),
    role: t("role"),
    skills: t("skills"),
    portfolio: t("portfolio"),
    submit: t("submit")
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-2xl font-semibold">{t("title")}</h1>
      <OnboardingForm locale={locale} defaultValues={profile} labels={labels} />
    </div>
  );
}

import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { getSupabaseServerClient } from "@/lib/supabase";
import { buildPageMetadata } from "@/lib/seo";
import { RegisterForm } from "./register-form";

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.register" });
  // Account creation forms are low-value, often-duplicated search results
  // (every community site has one) — noindex keeps it out of the index
  // while still letting it be linked/followed normally.
  return buildPageMetadata({
    locale,
    pathWithoutLocale: "/register",
    title: t("title"),
    description: t("description"),
    noIndex: true
  });
}

export default async function RegisterPage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("register");

  const supabase = await getSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (user) {
    redirect(`/${locale}`);
  }

  const labels = {
    username: t("username"),
    password: t("password"),
    confirmPassword: t("confirmPassword"),
    submit: t("submit"),
    submitting: t("submitting"),
    passwordMismatch: t("passwordMismatch")
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="font-display text-2xl font-semibold">{t("title")}</h1>
      <p className="mt-2 text-sm text-white/60">{t("subtitle")}</p>
      <RegisterForm labels={labels} />
      <p className="mt-6 text-center text-sm text-white/50">
        {t("haveAccount")}{" "}
        <a href={`/${locale}`} className="text-brand-blue hover:underline">
          {t("loginLink")}
        </a>
      </p>
    </div>
  );
}

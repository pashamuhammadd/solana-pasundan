import { getTranslations, setRequestLocale } from "next-intl/server";
import { Button, Wordmark } from "@solana-pasundan/ui";

export default async function HomePage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");

  return (
    <>
      <section className="relative overflow-hidden bg-brand-gradient-radial">
        <div className="mx-auto flex max-w-4xl flex-col items-center px-4 py-24 text-center sm:px-6">
          <p className="font-display text-xs tracking-[0.3em] text-brand-teal">{t("tagline")}</p>
          <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl">
            {t("heroTitle")}
          </h1>
          <p className="mt-5 max-w-2xl text-white/70">{t("heroSubtitle")}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg">{t("ctaPrimary")}</Button>
            <Button size="lg" variant="outline">
              {t("ctaSecondary")}
            </Button>
          </div>

          <dl className="mt-16 grid w-full grid-cols-3 gap-4 border-t border-ink-muted pt-8">
            <Stat value="0" label={t("statsBuilders")} />
            <Stat value="0" label={t("statsProjects")} />
            <Stat value="0" label={t("statsEvents")} />
          </dl>
        </div>
      </section>

      <section id="about" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 className="text-center font-display text-2xl font-semibold">{t("focusTitle")}</h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          <FocusCard title={t("focusDev")} body={t("focusDevBody")} />
          <FocusCard title={t("focusCollab")} body={t("focusCollabBody")} />
          <FocusCard title={t("focusEcosystem")} body={t("focusEcosystemBody")} />
        </div>
      </section>

      <footer className="border-t border-ink-muted py-10 text-center text-sm text-white/40">
        <Wordmark className="text-base" />
        <p className="mt-2">© {new Date().getFullYear()} Solana Pasundan</p>
      </footer>
    </>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="font-display text-3xl font-bold text-white">{value}</p>
      <p className="mt-1 text-xs text-white/50">{label}</p>
    </div>
  );
}

function FocusCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl2 border border-ink-muted bg-ink-surface p-6">
      <h3 className="font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm text-white/60">{body}</p>
    </div>
  );
}

import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Button, AnimatedCounter, Reveal } from "@solana-pasundan/ui";
import { getSupabaseServerClient } from "@/lib/supabase";
import { buildPageMetadata, SITE_NAME, SITE_URL, jsonLdHtml } from "@/lib/seo";

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.home" });
  return buildPageMetadata({
    locale,
    pathWithoutLocale: "",
    title: t("title"),
    description: t("description")
  });
}

export default async function HomePage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");

  // WebSite JSON-LD with a SearchAction: tells Google the Builder Directory
  // search is a valid site search endpoint, which is what powers the
  // sitelinks search box in search results for well-established sites.
  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/${locale}/builders?q={search_term_string}`,
      "query-input": "required name=search_term_string"
    }
  };

  // Real, live counts for the landing page stats — not hardcoded zeros.
  // All three tables are publicly readable via RLS, so a plain head-count
  // query works without auth.
  const supabase = await getSupabaseServerClient();
  const [{ count: builderCount }, { count: projectCount }, { count: activityCount }] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("showcase_projects").select("id", { count: "exact", head: true }),
    supabase.from("forum_threads").select("id", { count: "exact", head: true })
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(websiteJsonLd) }}
      />
      <section className="relative overflow-hidden bg-brand-gradient-radial">
        <div className="mx-auto flex max-w-4xl flex-col items-center px-4 py-24 text-center sm:px-6">
          <Reveal className="flex flex-col items-center">
            <p className="font-display text-xs tracking-[0.3em] text-brand-teal">{t("tagline")}</p>
            <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl">{t("heroTitle")}</h1>
            <p className="mt-5 max-w-2xl text-white/70">{t("heroSubtitle")}</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <a href={`/${locale}/builders`}>
                <Button size="lg">{t("ctaPrimary")}</Button>
              </a>
              <a href={process.env.NEXT_PUBLIC_FORUM_URL ?? "/forum"}>
                <Button size="lg" variant="outline">
                  {t("ctaSecondary")}
                </Button>
              </a>
            </div>
          </Reveal>

          <Reveal delayMs={150} className="w-full">
            <dl className="mt-16 grid w-full grid-cols-3 gap-4 border-t border-ink-muted pt-8">
              <Stat value={builderCount ?? 0} label={t("statsBuilders")} />
              <Stat value={projectCount ?? 0} label={t("statsProjects")} />
              <Stat value={activityCount ?? 0} label={t("statsEvents")} />
            </dl>
          </Reveal>
        </div>
      </section>

      <section id="about" className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
        <Reveal className="flex flex-col items-center">
          <p className="font-display text-xs tracking-[0.3em] text-brand-blue">{t("aboutEyebrow")}</p>
          <h2 className="mt-3 text-2xl font-semibold sm:text-3xl">{t("aboutTitle")}</h2>
          <p className="mt-4 max-w-2xl text-white/70">{t("aboutBody")}</p>
        </Reveal>
      </section>

      <section className="border-y border-ink-muted bg-ink-surface/40">
        <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
          <Reveal className="flex flex-col items-center">
            <p className="font-display text-xs tracking-[0.3em] text-brand-purple">{t("visionEyebrow")}</p>
            <h2 className="mt-3 text-2xl font-semibold sm:text-3xl">{t("visionTitle")}</h2>
            <p className="mt-4 max-w-2xl text-white/70">{t("visionBody")}</p>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <Reveal>
          <h2 className="text-center font-display text-2xl font-semibold">{t("focusTitle")}</h2>
        </Reveal>
        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          <Reveal>
            <FocusCard title={t("focusDev")} body={t("focusDevBody")} />
          </Reveal>
          <Reveal delayMs={100}>
            <FocusCard title={t("focusCollab")} body={t("focusCollabBody")} />
          </Reveal>
          <Reveal delayMs={200}>
            <FocusCard title={t("focusEcosystem")} body={t("focusEcosystemBody")} />
          </Reveal>
        </div>
      </section>
    </>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="transition-transform duration-300 hover:-translate-y-0.5">
      <p className="font-display text-3xl font-bold text-white">
        <AnimatedCounter value={value} />
      </p>
      <p className="mt-1 text-xs text-white/50">{label}</p>
    </div>
  );
}

function FocusCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="group rounded-xl2 border border-ink-muted bg-ink-surface p-6 transition-all duration-300 hover:-translate-y-1 hover:border-brand-blue/50 hover:shadow-glow">
      <h3 className="font-semibold text-white transition-colors group-hover:text-brand-teal">{title}</h3>
      <p className="mt-2 text-sm text-white/60">{body}</p>
    </div>
  );
}

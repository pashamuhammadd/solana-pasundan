import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.devlog" });
  return buildPageMetadata({
    locale,
    pathWithoutLocale: "/devlog",
    title: t("title"),
    description: t("description")
  });
}

interface GitHubCommit {
  sha: string;
  html_url: string;
  commit: {
    message: string;
    author: { name: string; date: string };
  };
}

const REPO = "pashamuhammadd/solana-pasundan";

/**
 * Pulls recent commits straight from the public GitHub REST API — no
 * database involved. Revalidates every 5 minutes (Next.js fetch cache), so
 * this page never hammers GitHub's unauthenticated rate limit (60 req/hr).
 * Set GITHUB_TOKEN in the environment to raise that limit or to read a
 * private repo — this route works with or without it.
 */
async function fetchCommits(): Promise<GitHubCommit[]> {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json" };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/commits?per_page=30`, {
      headers,
      next: { revalidate: 300 }
    });
    if (!res.ok) return [];
    return (await res.json()) as GitHubCommit[];
  } catch {
    return [];
  }
}

export default async function DevLogPage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("devlog");

  const commits = await fetchCommits();

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-2xl font-semibold">{t("title")}</h1>
      <p className="mt-2 text-sm text-white/60">{t("subtitle")}</p>

      <div className="mt-8 overflow-hidden rounded-xl2 border border-ink-muted bg-black">
        <div className="flex items-center gap-2 border-b border-ink-muted bg-ink-surface px-4 py-3">
          <span className="h-3 w-3 rounded-full bg-red-500/70" />
          <span className="h-3 w-3 rounded-full bg-yellow-500/70" />
          <span className="h-3 w-3 rounded-full bg-green-500/70" />
          <span className="ml-3 truncate font-mono text-xs text-white/40">
            git log --oneline -- solana-pasundan
          </span>
        </div>

        <div className="max-h-[70vh] overflow-y-auto p-4 font-mono text-sm">
          {commits.length === 0 ? (
            <p className="text-white/40">{t("empty")}</p>
          ) : (
            commits.map((commit) => (
              <a
                key={commit.sha}
                href={commit.html_url}
                target="_blank"
                rel="noreferrer"
                className="mb-4 block border-l-2 border-brand-teal/40 pl-4 transition-colors hover:border-brand-teal"
              >
                <p className="text-brand-teal">
                  <span className="text-white/40">$</span> commit {commit.sha.slice(0, 7)}
                </p>
                <p className="text-white/50">
                  Author: {commit.commit.author.name} ·{" "}
                  {new Date(commit.commit.author.date).toLocaleString(locale === "id" ? "id-ID" : "en-US")}
                </p>
                <p className="mt-1 text-white/90">{commit.commit.message.split("\n")[0]}</p>
              </a>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

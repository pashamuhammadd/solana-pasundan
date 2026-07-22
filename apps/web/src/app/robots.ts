import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

/**
 * Only `/api/` is disallowed here. Low-value pages like `/register` and
 * `/onboarding` are deliberately NOT disallowed — they carry a `noindex`
 * meta tag instead (see their `generateMetadata`), which is the correct
 * way to keep a page out of the index while still letting Google crawl it
 * to see that tag. Blocking crawl via robots.txt would hide the noindex
 * tag from Google entirely, which can backfire (the URL can still surface
 * in results with no snippet).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/"]
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL
  };
}

"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./types";

/**
 * Browser-side Supabase client. Safe to call anywhere in client
 * components — reuses the singleton pattern @supabase/ssr expects.
 *
 * NEXT_PUBLIC_COOKIE_DOMAIN must be set to `.solanapasundan.fun` in
 * production so the auth session cookie is readable by both
 * solanapasundan.fun and forum.solanapasundan.fun (single sign-on).
 */
export function createSupabaseBrowserClient() {
  const cookieDomain = process.env.NEXT_PUBLIC_COOKIE_DOMAIN;

  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    cookieDomain
      ? {
          cookieOptions: {
            domain: cookieDomain,
            sameSite: "lax",
            secure: true
          }
        }
      : undefined
  );
}

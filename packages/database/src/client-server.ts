import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { Database } from "./types";

/**
 * Server-side Supabase client for use inside Next.js Server Components,
 * Route Handlers, and Server Actions. Pass the `cookies()` store from
 * `next/headers` in the calling app (kept as a param here so this
 * package has no direct dependency on a specific Next.js version).
 */
export function createSupabaseServerClient(cookieStore: {
  get(name: string): { value: string } | undefined;
  set(name: string, value: string, options: CookieOptions): void;
}) {
  const cookieDomain = process.env.NEXT_PUBLIC_COOKIE_DOMAIN;

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          // Server Components can't set cookies (Next.js throws) — this is
          // expected when this client is used for a read-only render; the
          // token refresh that triggered the `set` call is a no-op there.
          // Route Handlers and Server Actions (where writes actually need
          // to persist, e.g. /api/auth/verify) can mutate cookies freely.
          try {
            cookieStore.set(name, value, {
              ...options,
              domain: cookieDomain ?? options.domain,
              sameSite: "lax",
              secure: true
            });
          } catch {
            // Ignore — see comment above.
          }
        },
        remove(name: string, options: CookieOptions) {
          try {
            cookieStore.set(name, "", {
              ...options,
              domain: cookieDomain ?? options.domain,
              maxAge: 0
            });
          } catch {
            // Ignore — see comment above.
          }
        }
      }
    }
  );
}

import { createClient } from "@supabase/supabase-js";

/**
 * Plain (non-SSR, cookie-free) Supabase client using only the public anon
 * key. Safe to call outside a per-request context — e.g. `sitemap.ts` and
 * `opengraph-image.tsx`, which Next.js may render at build time or during
 * ISR revalidation rather than strictly per-request, where `next/headers`'
 * `cookies()` (required by `createSupabaseServerClient`) isn't guaranteed
 * to be available.
 *
 * Only ever touches publicly-readable tables (RLS `using (true)`, e.g.
 * `profiles`, `showcase_projects`, `forum_categories`, `forum_threads`) —
 * never use this for anything auth-scoped.
 *
 * Deliberately NOT generic over `Database` (same reasoning as
 * `client-server.ts`): the hand-written `Database` type in `./types.ts`
 * isn't a full generated schema, and wiring it in previously produced
 * incorrect `never` types on some queries. Callers narrow the shape
 * themselves via the exported row interfaces (`Profile`, `ShowcaseProject`,
 * etc.) where needed.
 */
export function createSupabasePublicClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
}

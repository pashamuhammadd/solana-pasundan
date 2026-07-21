import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

/**
 * Service-role Supabase client. NEVER import this into anything that
 * ships to the browser — the `server-only` import above makes any
 * accidental client-bundle inclusion a build-time error.
 *
 * Used for: wallet sign-in verification, issuing magic-link sessions,
 * admin-only writes (e.g. seeding forum categories).
 */
export function createSupabaseAdminClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  );
}

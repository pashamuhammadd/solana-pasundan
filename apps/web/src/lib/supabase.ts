import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@solana-pasundan/database";

/** Convenience wrapper: builds a Supabase server client bound to the
 * current request's cookies, for use in Server Components / Server Actions. */
export async function getSupabaseServerClient() {
  const cookieStore = await cookies();
  return createSupabaseServerClient(cookieStore);
}

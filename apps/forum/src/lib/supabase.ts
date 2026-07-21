import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@solana-pasundan/database";

/** Reads the SSO session cookie shared with the main site
 * (NEXT_PUBLIC_COOKIE_DOMAIN=.solanapasundan.fun) — the forum never issues
 * its own session, it only ever reads the one set at solanapasundan.fun. */
export async function getSupabaseServerClient() {
  const cookieStore = await cookies();
  return createSupabaseServerClient(cookieStore);
}

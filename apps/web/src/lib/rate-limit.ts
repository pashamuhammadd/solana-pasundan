import "server-only";
import { createSupabaseAdminClient } from "@solana-pasundan/database";

/**
 * Simple DB-backed sliding-window rate limiter (see
 * supabase/migrations/0003_rate_limit_hits.sql for why this is a Postgres
 * table instead of Redis). Returns `true` if the request is allowed, `false`
 * if the caller has exceeded `limit` hits for `key` within `windowSeconds`.
 *
 * Call this BEFORE doing the expensive/sensitive work, and only record a hit
 * when the check passes (so a client that's already blocked doesn't keep
 * resetting its own window).
 */
export async function checkRateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const admin = createSupabaseAdminClient();
  const windowStart = new Date(Date.now() - windowSeconds * 1000).toISOString();

  const { count, error: countError } = await admin
    .from("rate_limit_hits")
    .select("id", { count: "exact", head: true })
    .eq("key", key)
    .gte("created_at", windowStart);

  // Fail OPEN on a counting error (e.g. transient DB issue) rather than
  // locking everyone out of sign-in because the rate limiter itself broke.
  if (countError) return true;

  if ((count ?? 0) >= limit) return false;

  await admin.from("rate_limit_hits").insert({ key });

  // Opportunistic cleanup so this table doesn't grow forever — cheap to run
  // occasionally rather than on every single request.
  if (Math.random() < 0.05) {
    const cutoff = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    await admin.from("rate_limit_hits").delete().lt("created_at", cutoff);
  }

  return true;
}

/** Best-effort client IP extraction behind Vercel's proxy. */
export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

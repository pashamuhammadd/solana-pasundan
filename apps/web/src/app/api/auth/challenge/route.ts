import { NextResponse } from "next/server";
import bs58 from "bs58";
import { createSupabaseAdminClient } from "@solana-pasundan/database";
import { buildChallengeMessage, challengeExpiryDate, generateNonce } from "@/lib/solana-auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const { walletAddress } = (await request.json()) as { walletAddress?: string };

  if (!walletAddress || !isLikelyBase58PublicKey(walletAddress)) {
    return NextResponse.json({ error: "walletAddress tidak valid." }, { status: 400 });
  }

  // Per-wallet AND per-IP limits: per-wallet stops one address from being
  // hammered, per-IP stops a single script from cycling through many
  // throwaway keypairs (which cost nothing to generate).
  const ip = getClientIp(request);
  const [walletOk, ipOk] = await Promise.all([
    checkRateLimit(`challenge:wallet:${walletAddress}`, 5, 5 * 60),
    checkRateLimit(`challenge:ip:${ip}`, 20, 5 * 60)
  ]);

  if (!walletOk || !ipOk) {
    return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." }, { status: 429 });
  }

  const admin = createSupabaseAdminClient();
  const nonce = generateNonce();

  const { error } = await admin.from("auth_challenges").insert({
    wallet_address: walletAddress,
    nonce,
    expires_at: challengeExpiryDate().toISOString()
  });

  if (error) {
    return NextResponse.json({ error: "Gagal membuat challenge." }, { status: 500 });
  }

  return NextResponse.json({ message: buildChallengeMessage(nonce) });
}

function isLikelyBase58PublicKey(value: string) {
  try {
    return bs58.decode(value).length === 32;
  } catch {
    return false;
  }
}

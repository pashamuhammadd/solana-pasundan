import nacl from "tweetnacl";
import bs58 from "bs58";

const CHALLENGE_TTL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Fixed app domain used in the signed message (SIWS/SIWE-style domain
 * binding). This is intentionally read from a server-side env var rather
 * than the incoming request's Host header, so an attacker can't just
 * forward the request through their own domain and have it echoed back
 * as "legitimate." Without this, a phished signature obtained on a
 * lookalike site could be replayed against the real /api/auth/verify —
 * see docs/ARCHITECTURE.md for the full writeup.
 */
function appDomain(): string {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://solanapasundan.fun").host;
  } catch {
    return "solanapasundan.fun";
  }
}

export function buildChallengeMessage(nonce: string) {
  const domain = appDomain();
  return [
    `${domain} ingin memverifikasi kepemilikan wallet kamu.`,
    "",
    `Domain: ${domain}`,
    `Nonce: ${nonce}`,
    "",
    "Tanda tangan ini hanya berlaku untuk situs di atas dan tidak memicu transaksi ataupun biaya apa pun.",
    "Jangan tanda tangani pesan ini jika kamu diminta melakukannya oleh situs lain."
  ].join("\n");
}

export function generateNonce() {
  return bs58.encode(nacl.randomBytes(24));
}

export function challengeExpiryDate() {
  return new Date(Date.now() + CHALLENGE_TTL_MS);
}

export function isExpired(expiresAt: string) {
  return new Date(expiresAt).getTime() < Date.now();
}

/**
 * Verifies an ed25519 signature produced by `wallet.signMessage` against
 * the challenge message, using the wallet's base58 public key.
 */
export function verifyWalletSignature({
  message,
  signature,
  walletAddress
}: {
  message: string;
  signature: string;
  walletAddress: string;
}): boolean {
  try {
    const messageBytes = new TextEncoder().encode(message);
    const signatureBytes = bs58.decode(signature);
    const publicKeyBytes = bs58.decode(walletAddress);
    return nacl.sign.detached.verify(messageBytes, signatureBytes, publicKeyBytes);
  } catch {
    return false;
  }
}

/** Deterministic, non-guessable placeholder email used only as the Supabase
 * auth identity for wallet-first accounts (no real inbox — never emailed to). */
export function walletShadowEmail(walletAddress: string) {
  return `${walletAddress.toLowerCase()}@wallet.solanapasundan.fun`;
}

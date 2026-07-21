import nacl from "tweetnacl";
import bs58 from "bs58";

const CHALLENGE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export function buildChallengeMessage(nonce: string) {
  return [
    "Solana Pasundan ingin memverifikasi kepemilikan wallet kamu.",
    "",
    `Nonce: ${nonce}`,
    "",
    "Tanda tangan ini tidak memicu transaksi ataupun biaya apa pun."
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

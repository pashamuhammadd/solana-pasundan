"use client";

import { useCallback, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import bs58 from "bs58";
import { Button } from "./Button";

export type WalletAuthStatus = "idle" | "connecting" | "signing" | "verifying" | "error";

interface UseWalletAuthOptions {
  /** Base URL of the app exposing /api/auth/challenge + /api/auth/verify (empty = same origin). */
  authApiBase?: string;
  onSuccess?: (result: { isNewUser: boolean }) => void;
}

const KNOWN_PROVIDERS = ["phantom", "solflare", "backpack"] as const;

function detectProvider(adapterName?: string): "phantom" | "solflare" | "backpack" | "other" {
  const normalized = adapterName?.toLowerCase() ?? "";
  return (KNOWN_PROVIDERS.find((name) => normalized.includes(name)) ?? "other") as
    | "phantom"
    | "solflare"
    | "backpack"
    | "other";
}

/**
 * Drives the "connect wallet -> sign challenge -> verify server-side ->
 * Supabase session cookie is set" flow described in docs/ARCHITECTURE.md.
 *
 * This hook only talks to the two auth API routes; it doesn't know about
 * Supabase directly; the route handlers do the actual verification with
 * the service-role key so the signature check + session issuance never
 * touches the browser.
 */
export function useWalletAuth({ authApiBase = "", onSuccess }: UseWalletAuthOptions = {}) {
  const { publicKey, signMessage, connected, connecting, wallet } = useWallet();
  const { setVisible } = useWalletModal();
  const [status, setStatus] = useState<WalletAuthStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const signIn = useCallback(async () => {
    setError(null);

    if (!connected || !publicKey) {
      setVisible(true);
      return;
    }

    if (!signMessage) {
      setError("Wallet ini tidak mendukung penandatanganan pesan.");
      setStatus("error");
      return;
    }

    try {
      setStatus("signing");
      const walletAddress = publicKey.toBase58();

      const challengeRes = await fetch(`${authApiBase}/api/auth/challenge`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletAddress })
      });
      if (!challengeRes.ok) throw new Error("Gagal membuat challenge sign-in.");
      const { message } = (await challengeRes.json()) as { message: string };

      const signature = await signMessage(new TextEncoder().encode(message));

      setStatus("verifying");
      const verifyRes = await fetch(`${authApiBase}/api/auth/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          walletAddress,
          signature: bs58.encode(signature),
          provider: detectProvider(wallet?.adapter.name)
        })
      });
      if (!verifyRes.ok) throw new Error("Verifikasi tanda tangan gagal.");
      const { isNewUser } = (await verifyRes.json()) as { isNewUser: boolean };

      setStatus("idle");
      onSuccess?.({ isNewUser });
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Sign-in gagal.");
    }
  }, [authApiBase, connected, onSuccess, publicKey, setVisible, signMessage, wallet]);

  return { signIn, status: connecting ? "connecting" : status, error, connected };
}

export function WalletConnectButton({ authApiBase, onSuccess }: UseWalletAuthOptions) {
  const { signIn, status, error, connected } = useWalletAuth({ authApiBase, onSuccess });

  return (
    <div className="flex flex-col items-end gap-1">
      <Button onClick={signIn} disabled={status === "signing" || status === "verifying"}>
        {status === "connecting" && "Menghubungkan..."}
        {status === "signing" && "Menunggu tanda tangan..."}
        {status === "verifying" && "Memverifikasi..."}
        {(status === "idle" || status === "error") &&
          (connected ? "Verifikasi Wallet" : "Connect Wallet")}
      </Button>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}

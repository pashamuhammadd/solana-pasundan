"use client";

import { useMemo, type ReactNode } from "react";
import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import type { Adapter } from "@solana/wallet-adapter-base";

// Phantom, Solflare, and Backpack all ship first-class Wallet Standard
// support, so the adapter auto-detects them without needing the legacy
// per-wallet adapter packages. `wallets` stays an empty array on purpose —
// see https://github.com/anza-xyz/wallet-adapter for the Wallet Standard
// migration this relies on. Add legacy adapters here only if a wallet you
// need doesn't support Wallet Standard yet.
const WALLETS: Adapter[] = [];

export function SolanaWalletProviders({ children }: { children: ReactNode }) {
  const endpoint =
    process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.mainnet-beta.solana.com";

  const wallets = useMemo(() => WALLETS, []);

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>{children}</WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}

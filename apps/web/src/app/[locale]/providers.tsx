"use client";

import type { ReactNode } from "react";
import { SolanaWalletProviders } from "@solana-pasundan/ui";
import "@solana/wallet-adapter-react-ui/styles.css";

export function Providers({ children }: { children: ReactNode }) {
  return <SolanaWalletProviders>{children}</SolanaWalletProviders>;
}

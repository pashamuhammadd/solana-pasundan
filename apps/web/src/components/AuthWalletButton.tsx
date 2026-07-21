"use client";

import { useRouter, usePathname } from "@/i18n/navigation";
import { WalletConnectButton } from "@solana-pasundan/ui";

/**
 * App-specific wrapper around the shared WalletConnectButton: routes a
 * brand-new wallet-first signup to /onboarding, otherwise just refreshes
 * server components so they pick up the new session cookie.
 */
export function AuthWalletButton() {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <WalletConnectButton
      onSuccess={({ isNewUser }) => {
        if (isNewUser) {
          router.push("/onboarding");
        } else if (pathname !== "/onboarding") {
          router.refresh();
        }
      }}
    />
  );
}

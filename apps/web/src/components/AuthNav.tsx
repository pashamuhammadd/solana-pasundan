"use client";

import { useState } from "react";
import { useRouter, usePathname, Link } from "@/i18n/navigation";
import { LoginModal, type LoginModalLabels } from "@solana-pasundan/ui";

export interface AuthNavLabels extends LoginModalLabels {
  loginCta: string;
  logout: string;
}

export function AuthNav({
  username,
  walletLinked,
  labels
}: {
  username: string | null;
  walletLinked: boolean;
  labels: AuthNavLabels;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  function handleSuccess({ isNewUser }: { isNewUser: boolean }) {
    if (isNewUser) {
      router.push("/onboarding");
    } else if (pathname !== "/onboarding") {
      router.refresh();
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  if (username) {
    return (
      <div className="flex items-center gap-3">
        {!walletLinked && (
          <>
            <button
              onClick={() => setOpen(true)}
              className="hidden text-sm text-white/60 transition-colors hover:text-white sm:inline"
            >
              {labels.connectWallet}
            </button>
            <LoginModal
              open={open}
              onClose={() => setOpen(false)}
              onSuccess={handleSuccess}
              labels={labels}
              registerHref="/register"
              variant="link-wallet"
            />
          </>
        )}
        <Link
          href={`/builders/${username}`}
          className="rounded-lg border border-ink-muted px-3 py-1.5 text-sm text-white/70 transition-colors hover:border-brand-blue hover:text-white"
        >
          @{username}
        </Link>
        <button onClick={handleLogout} className="text-sm text-white/50 transition-colors hover:text-white">
          {labels.logout}
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-xl bg-brand-gradient px-4 py-2 text-sm font-semibold text-ink transition-all hover:opacity-90 hover:shadow-glow"
      >
        {labels.loginCta}
      </button>
      <LoginModal
        open={open}
        onClose={() => setOpen(false)}
        onSuccess={handleSuccess}
        labels={labels}
        registerHref="/register"
        variant="login"
      />
    </>
  );
}

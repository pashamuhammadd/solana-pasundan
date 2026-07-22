"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useWalletAuth } from "./WalletConnectButton";
import { Button } from "./Button";

export interface LoginModalLabels {
  modalTitle: string;
  linkWalletTitle: string;
  connectWallet: string;
  or: string;
  username: string;
  password: string;
  loginSubmit: string;
  noAccount: string;
  registerLink: string;
  close: string;
}

/**
 * Combined login surface: Connect Wallet (delegates to the existing
 * useWalletAuth flow) plus a username/password form, plus a link to
 * /register. Rendered as a simple centered modal — no focus-trap library,
 * just Escape/backdrop-click to close, which is enough for a single-field
 * form like this.
 *
 * Rendered via a portal into document.body: the navbar this is triggered
 * from uses `backdrop-blur` (a `backdrop-filter`), which some browsers
 * treat as establishing a new containing block for `position: fixed`
 * descendants — without the portal the overlay would size/center itself
 * against the navbar's small box instead of the viewport.
 *
 * `variant: "link-wallet"` renders a stripped-down version (wallet only,
 * no password form) for an already-logged-in user who hasn't connected a
 * wallet yet — reuses the same component instead of duplicating the wallet
 * button wiring.
 */
export function LoginModal({
  open,
  onClose,
  onSuccess,
  labels,
  registerHref,
  authApiBase = "",
  variant = "login"
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: (result: { isNewUser: boolean }) => void;
  labels: LoginModalLabels;
  registerHref: string;
  authApiBase?: string;
  variant?: "login" | "link-wallet";
}) {
  const wallet = useWalletAuth({
    authApiBase,
    onSuccess: (result) => {
      onSuccess(result);
      onClose();
    }
  });
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!open || !mounted) return null;

  async function handlePasswordLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch(`${authApiBase}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Login gagal.");
        return;
      }

      onSuccess({ isNewUser: false });
      onClose();
    } catch {
      setError("Login gagal. Coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const walletStatusLabel =
    wallet.status === "connecting"
      ? "Menghubungkan..."
      : wallet.status === "signing"
        ? "Menunggu tanda tangan..."
        : wallet.status === "verifying"
          ? "Memverifikasi..."
          : wallet.connected
            ? "Verifikasi Wallet"
            : labels.connectWallet;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      {/* Solana-gradient ring: 1.5px bg-brand-gradient padding "frame" around the ink-surface card, plus a soft glow */}
      <div
        className="w-full max-w-sm rounded-xl2 bg-brand-gradient p-[1.5px] shadow-glow-purple"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rounded-[calc(1.25rem-1.5px)] bg-ink-surface p-6">
          <div className="flex items-center justify-between">
            <h2 id="login-modal-title" className="font-display text-lg font-semibold">
              {variant === "link-wallet" ? labels.linkWalletTitle : labels.modalTitle}
            </h2>
            <button
              onClick={onClose}
              aria-label={labels.close}
              className="text-white/40 transition-colors hover:text-white"
            >
              ✕
            </button>
          </div>

          <Button
            onClick={wallet.signIn}
            disabled={wallet.status === "signing" || wallet.status === "verifying"}
            className="mt-5 w-full"
          >
            {walletStatusLabel}
          </Button>
          {wallet.error && <p className="mt-2 text-xs text-red-400">{wallet.error}</p>}

          {variant === "login" && (
            <>
              <div className="my-5 flex items-center gap-3 text-xs text-white/40">
                <span className="h-px flex-1 bg-ink-muted" />
                {labels.or}
                <span className="h-px flex-1 bg-ink-muted" />
              </div>

              <form onSubmit={handlePasswordLogin} className="space-y-3">
                <input
                  type="text"
                  required
                  placeholder={labels.username}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-xl border border-ink-muted bg-ink px-3.5 py-2.5 text-sm text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
                <input
                  type="password"
                  required
                  placeholder={labels.password}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-ink-muted bg-ink px-3.5 py-2.5 text-sm text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
                {error && <p className="text-xs text-red-400">{error}</p>}
                <Button type="submit" variant="secondary" disabled={isSubmitting} className="w-full">
                  {labels.loginSubmit}
                </Button>
              </form>

              <p className="mt-4 text-center text-xs text-white/50">
                {labels.noAccount}{" "}
                <a href={registerHref} className="text-brand-blue hover:underline">
                  {labels.registerLink}
                </a>
              </p>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

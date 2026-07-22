"use client";

import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@solana-pasundan/ui";

interface RegisterLabels {
  username: string;
  password: string;
  confirmPassword: string;
  submit: string;
  submitting: string;
  passwordMismatch: string;
}

export function RegisterForm({ labels }: { labels: RegisterLabels }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError(labels.passwordMismatch);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Registrasi gagal.");
        return;
      }

      router.push("/onboarding");
      router.refresh();
    } catch {
      setError("Registrasi gagal. Coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-5">
      <Field label={labels.username}>
        <input
          type="text"
          required
          minLength={3}
          maxLength={32}
          pattern="[a-z0-9_-]+"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="input"
        />
      </Field>

      <Field label={labels.password}>
        <input
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="input"
        />
      </Field>

      <Field label={labels.confirmPassword}>
        <input
          type="password"
          required
          minLength={8}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="input"
        />
      </Field>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? labels.submitting : labels.submit}
      </Button>

      <style jsx>{`
        .input {
          width: 100%;
          border-radius: 0.75rem;
          border: 1px solid #2a2a2e;
          background: #1a1a1a;
          padding: 0.625rem 0.875rem;
          color: white;
          font-family: inherit;
        }
        .input:focus {
          outline: 2px solid #00b6ff;
          outline-offset: 1px;
        }
      `}</style>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm text-white/70">{label}</span>
      {children}
    </label>
  );
}

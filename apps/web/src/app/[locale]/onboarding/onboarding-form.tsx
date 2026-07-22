"use client";

import { useTransition } from "react";
import type { Profile } from "@solana-pasundan/database";
import { Button } from "@solana-pasundan/ui";
import { saveOnboardingProfile } from "./actions";

const ROLE_OPTIONS: Array<{ value: Profile["role_category"]; label: string }> = [
  { value: "developer", label: "Developer" },
  { value: "designer", label: "Designer" },
  { value: "animator", label: "Animator" },
  { value: "content_creator", label: "Content Creator" },
  { value: "founder", label: "Founder" },
  { value: "investor", label: "Investor" },
  { value: "student", label: "Student" },
  { value: "other", label: "Other" }
];

interface OnboardingLabels {
  username: string;
  displayName: string;
  role: string;
  skills: string;
  portfolio: string;
  submit: string;
}

export function OnboardingForm({
  locale,
  defaultValues,
  labels
}: {
  locale: string;
  defaultValues: Profile | null;
  labels: OnboardingLabels;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <form
      className="mt-8 space-y-5"
      action={(formData) => startTransition(() => saveOnboardingProfile(locale, formData))}
    >
      <Field label={labels.username}>
        <input
          name="username"
          required
          minLength={3}
          maxLength={32}
          defaultValue={defaultValues?.username}
          pattern="[a-z0-9_-]+"
          className="input"
        />
      </Field>

      <Field label={labels.displayName}>
        <input name="displayName" required defaultValue={defaultValues?.display_name} className="input" />
      </Field>

      <Field label={labels.role}>
        <select name="role" defaultValue={defaultValues?.role_category ?? "other"} className="input">
          {ROLE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </Field>

      <Field label={labels.skills}>
        <input
          name="skills"
          placeholder="Rust, Anchor, Figma, After Effects"
          defaultValue={defaultValues?.skill_tags?.join(", ")}
          className="input"
        />
      </Field>

      <Field label={labels.portfolio}>
        <input
          name="portfolio"
          type="url"
          placeholder="https://github.com/username"
          defaultValue={defaultValues?.portfolio_url ?? ""}
          className="input"
        />
      </Field>

      <Button type="submit" disabled={isPending} className="w-full">
        {labels.submit}
      </Button>

      <style jsx>{`
        .input {
          width: 100%;
          border-radius: 0.75rem;
          border: 1px solid #2a2a2e;
          background: #1a1a1a;
          padding: 0.625rem 0.875rem;
          color: white;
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
"use client";

import { useTransition } from "react";
import { Button } from "@solana-pasundan/ui";
import { submitShowcaseProject } from "./actions";

interface ShowcaseFormLabels {
  title: string;
  tagline: string;
  description: string;
  projectUrl: string;
  repoUrl: string;
  coverImageUrl: string;
  tags: string;
  submit: string;
}

export function ShowcaseForm({ locale, labels }: { locale: string; labels: ShowcaseFormLabels }) {
  const [isPending, startTransition] = useTransition();

  return (
    <form
      className="mt-8 space-y-5"
      action={(formData) => startTransition(() => submitShowcaseProject(locale, formData))}
    >
      <Field label={labels.title}>
        <input name="title" required minLength={3} maxLength={120} className="input" />
      </Field>

      <Field label={labels.tagline}>
        <input name="tagline" required minLength={3} maxLength={160} className="input" />
      </Field>

      <Field label={labels.description}>
        <textarea name="description" required rows={6} className="input" />
      </Field>

      <Field label={labels.coverImageUrl}>
        <input name="coverImageUrl" type="url" placeholder="https://..." className="input" />
      </Field>

      <Field label={labels.projectUrl}>
        <input name="projectUrl" type="url" placeholder="https://..." className="input" />
      </Field>

      <Field label={labels.repoUrl}>
        <input name="repoUrl" type="url" placeholder="https://github.com/..." className="input" />
      </Field>

      <Field label={labels.tags}>
        <input name="tags" placeholder="Solana, Game, DeFi" className="input" />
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

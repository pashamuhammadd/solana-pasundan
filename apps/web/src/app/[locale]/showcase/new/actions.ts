"use server";

import { redirect } from "next/navigation";
import { getSupabaseServerClient } from "@/lib/supabase";

function slugify(input: string) {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .slice(0, 60) || "project"
  );
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export async function submitShowcaseProject(locale: string, formData: FormData) {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}`);
    return;
  }

  const title = String(formData.get("title") ?? "").trim();
  const tagline = String(formData.get("tagline") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const projectUrl = String(formData.get("projectUrl") ?? "").trim();
  const repoUrl = String(formData.get("repoUrl") ?? "").trim();
  const coverImageUrl = String(formData.get("coverImageUrl") ?? "").trim();
  const tags = String(formData.get("tags") ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 10);

  if (title.length < 3) throw new Error("Judul minimal 3 karakter.");
  if (tagline.length < 3) throw new Error("Tagline minimal 3 karakter.");
  if (!description) throw new Error("Deskripsi wajib diisi.");

  for (const [label, value] of [
    ["Project URL", projectUrl],
    ["Repo URL", repoUrl],
    ["Cover image URL", coverImageUrl]
  ] as const) {
    if (value && !isHttpUrl(value)) {
      throw new Error(`${label} harus berupa link http/https yang valid.`);
    }
  }

  const { data: profileRow, error: profileError } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .single();

  if (profileError || !profileRow) {
    throw new Error("Profil kamu belum lengkap — selesaikan onboarding dulu.");
  }

  const baseSlug = slugify(title);
  const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;

  const { error } = await supabase.from("showcase_projects").insert({
    profile_id: user.id,
    title,
    slug,
    tagline,
    description,
    project_url: projectUrl || null,
    repo_url: repoUrl || null,
    cover_image_url: coverImageUrl || null,
    tags
  });

  if (error) throw new Error(error.message);

  redirect(`/${locale}/showcase/${profileRow.username}/${slug}`);
}

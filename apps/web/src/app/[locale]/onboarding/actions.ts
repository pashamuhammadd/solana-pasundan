"use server";

import { redirect } from "next/navigation";
import { getSupabaseServerClient } from "@/lib/supabase";
import type { RoleCategory } from "@solana-pasundan/database";

export async function saveOnboardingProfile(locale: string, formData: FormData) {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}`);
    return;
  }

  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const displayName = String(formData.get("displayName") ?? "").trim();
  const roleCategory = String(formData.get("role") ?? "other") as RoleCategory;
  const skillTags = String(formData.get("skills") ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  const portfolioUrl = String(formData.get("portfolio") ?? "").trim() || null;

  if (username.length < 3) {
    throw new Error("Username minimal 3 karakter.");
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      username,
      display_name: displayName || username,
      role_category: roleCategory,
      skill_tags: skillTags,
      portfolio_url: portfolioUrl
    })
    .eq("id", user.id);

  if (error) {
    throw new Error(error.message);
  }

  redirect(`/${locale}/builders/${username}`);
}

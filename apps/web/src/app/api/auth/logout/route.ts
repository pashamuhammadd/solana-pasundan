import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@solana-pasundan/database";

export async function POST() {
  const cookieStore = await cookies();
  const supabaseServer = createSupabaseServerClient(cookieStore);
  await supabaseServer.auth.signOut();
  return NextResponse.json({ ok: true });
}

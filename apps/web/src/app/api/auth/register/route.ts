import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@solana-pasundan/database";
import { usernameShadowEmail, isValidUsername, isValidPassword } from "@/lib/username-auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const { username, password } = (await request.json()) as { username?: string; password?: string };
  const normalizedUsername = (username ?? "").trim().toLowerCase();

  if (!isValidUsername(normalizedUsername)) {
    return NextResponse.json(
      { error: "Username harus 3-32 karakter: huruf kecil, angka, underscore, atau strip." },
      { status: 400 }
    );
  }
  if (!password || !isValidPassword(password)) {
    return NextResponse.json({ error: "Password minimal 8 karakter." }, { status: 400 });
  }

  const ip = getClientIp(request);
  const ipOk = await checkRateLimit(`register:ip:${ip}`, 10, 15 * 60);
  if (!ipOk) {
    return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." }, { status: 429 });
  }

  const admin = createSupabaseAdminClient();
  const cookieStore = await cookies();
  const supabaseServer = createSupabaseServerClient(cookieStore);

  const { data: existingProfile } = await admin
    .from("profiles")
    .select("id")
    .eq("username", normalizedUsername)
    .maybeSingle();

  if (existingProfile) {
    return NextResponse.json({ error: "Username sudah dipakai." }, { status: 409 });
  }

  const shadowEmail = usernameShadowEmail(normalizedUsername);

  // email_confirm: true is required here (same reasoning as the wallet
  // signup flow) — the shadow email can never receive a real confirmation
  // email, so this has to go through the service-role admin client rather
  // than a plain client-side supabase.auth.signUp() call.
  const { data: created, error: createUserError } = await admin.auth.admin.createUser({
    email: shadowEmail,
    password,
    email_confirm: true
  });

  if (createUserError || !created.user) {
    return NextResponse.json({ error: "Gagal membuat akun. Coba username lain." }, { status: 500 });
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: created.user.id,
    username: normalizedUsername,
    display_name: normalizedUsername,
    role_category: "other"
  });

  if (profileError) {
    // Don't leave a dangling auth.users row with no profile — cascades to
    // profiles/wallet_links automatically. Same pattern as the wallet
    // verify route.
    await admin.auth.admin.deleteUser(created.user.id);
    return NextResponse.json({ error: "Gagal membuat profil. Coba lagi." }, { status: 500 });
  }

  // We already have the password, so unlike wallet auth (no password to
  // grant against) we can just sign in directly instead of the
  // generateLink/verifyOtp trick — this sets the session cookies via the
  // server client's cookie handling.
  const { error: signInError } = await supabaseServer.auth.signInWithPassword({
    email: shadowEmail,
    password
  });

  if (signInError) {
    return NextResponse.json(
      { error: "Akun berhasil dibuat, tapi login otomatis gagal. Coba login manual." },
      { status: 500 }
    );
  }

  return NextResponse.json({ isNewUser: true });
}

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@solana-pasundan/database";
import { usernameShadowEmail } from "@/lib/username-auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const { username, password } = (await request.json()) as { username?: string; password?: string };

  if (!username || !password) {
    return NextResponse.json({ error: "Username dan password wajib diisi." }, { status: 400 });
  }

  const normalizedUsername = username.trim().toLowerCase();
  const ip = getClientIp(request);

  const [userOk, ipOk] = await Promise.all([
    checkRateLimit(`login:user:${normalizedUsername}`, 8, 10 * 60),
    checkRateLimit(`login:ip:${ip}`, 25, 10 * 60)
  ]);

  if (!userOk || !ipOk) {
    return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." }, { status: 429 });
  }

  const cookieStore = await cookies();
  const supabaseServer = createSupabaseServerClient(cookieStore);

  const { error } = await supabaseServer.auth.signInWithPassword({
    email: usernameShadowEmail(normalizedUsername),
    password
  });

  // Deliberately generic message — don't reveal whether the username exists
  // or the password was wrong (avoids username enumeration).
  if (error) {
    return NextResponse.json({ error: "Username atau password salah." }, { status: 401 });
  }

  return NextResponse.json({ isNewUser: false });
}

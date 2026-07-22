import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@solana-pasundan/database";
import { buildChallengeMessage, isExpired, verifyWalletSignature, walletShadowEmail } from "@/lib/solana-auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const { walletAddress, signature, provider } = (await request.json()) as {
    walletAddress?: string;
    signature?: string;
    provider?: "phantom" | "solflare" | "backpack" | "other";
  };

  if (!walletAddress || !signature) {
    return NextResponse.json({ error: "walletAddress dan signature wajib diisi." }, { status: 400 });
  }

  const ip = getClientIp(request);
  const [walletOk, ipOk] = await Promise.all([
    checkRateLimit(`verify:wallet:${walletAddress}`, 5, 5 * 60),
    checkRateLimit(`verify:ip:${ip}`, 20, 5 * 60)
  ]);

  if (!walletOk || !ipOk) {
    return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." }, { status: 429 });
  }

  const admin = createSupabaseAdminClient();
  const cookieStore = await cookies();
  const supabaseServer = createSupabaseServerClient(cookieStore);

  // 1. Fetch the most recent unconsumed challenge for this wallet.
  const { data: challenge } = await admin
    .from("auth_challenges")
    .select("*")
    .eq("wallet_address", walletAddress)
    .is("consumed_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!challenge || isExpired(challenge.expires_at)) {
    return NextResponse.json({ error: "Challenge tidak ditemukan atau kedaluwarsa." }, { status: 400 });
  }

  const message = buildChallengeMessage(challenge.nonce);
  const isValid = verifyWalletSignature({ message, signature, walletAddress });
  if (!isValid) {
    return NextResponse.json({ error: "Tanda tangan tidak valid." }, { status: 401 });
  }

  // Atomically claim the challenge: the update only affects a row that's
  // still unconsumed, so if two requests race for the same challenge (e.g.
  // a double-submit from a flaky connection), only the first one gets a row
  // back and the second is rejected instead of both racing through account
  // creation below.
  const { data: claimed, error: claimError } = await admin
    .from("auth_challenges")
    .update({ consumed_at: new Date().toISOString() })
    .eq("id", challenge.id)
    .is("consumed_at", null)
    .select("id")
    .maybeSingle();

  if (claimError || !claimed) {
    return NextResponse.json({ error: "Challenge sudah digunakan." }, { status: 400 });
  }

  // 2. Figure out who's signing in.
  const {
    data: { user: currentUser }
  } = await supabaseServer.auth.getUser();

  const { data: existingLink } = await admin
    .from("wallet_links")
    .select("profile_id")
    .eq("wallet_address", walletAddress)
    .maybeSingle();

  let targetProfileId: string;
  let isNewUser = false;

  if (existingLink) {
    if (currentUser && currentUser.id !== existingLink.profile_id) {
      return NextResponse.json(
        { error: "Wallet ini sudah terhubung ke akun Solana Pasundan lain." },
        { status: 409 }
      );
    }
    targetProfileId = existingLink.profile_id;
  } else if (currentUser) {
    // Linking a new wallet to an already-authenticated account (e.g. the
    // user originally signed up with username/password).
    targetProfileId = currentUser.id;

    const { error: linkInsertError } = await admin.from("wallet_links").insert({
      profile_id: targetProfileId,
      wallet_address: walletAddress,
      provider: provider ?? "other"
    });
    if (linkInsertError) {
      return NextResponse.json({ error: "Gagal menghubungkan wallet." }, { status: 500 });
    }

    const { error: profileUpdateError } = await admin
      .from("profiles")
      .update({ primary_wallet_address: walletAddress, wallet_verified_at: new Date().toISOString() })
      .eq("id", targetProfileId);
    if (profileUpdateError) {
      return NextResponse.json({ error: "Gagal memperbarui profil." }, { status: 500 });
    }
  } else {
    // Brand-new, wallet-first signup. A minimal profile is created now with
    // a generated username; the client redirects to /onboarding afterwards
    // so the person can pick a real username, role, and skills.
    isNewUser = true;
    const shadowEmail = walletShadowEmail(walletAddress);

    const { data: created, error: createUserError } = await admin.auth.admin.createUser({
      email: shadowEmail,
      email_confirm: true
    });

    if (createUserError || !created.user) {
      return NextResponse.json({ error: "Gagal membuat akun." }, { status: 500 });
    }

    targetProfileId = created.user.id;
    const shortAddress = `${walletAddress.slice(0, 4)}${walletAddress.slice(-4)}`.toLowerCase();

    const { error: profileInsertError } = await admin.from("profiles").insert({
      id: targetProfileId,
      username: `builder-${shortAddress}`,
      display_name: `Builder ${shortAddress}`,
      role_category: "other",
      primary_wallet_address: walletAddress,
      wallet_verified_at: new Date().toISOString()
    });

    if (profileInsertError) {
      // Don't leave a dangling auth.users row with no profile behind it —
      // deleting the user cascades to profiles/wallet_links automatically.
      await admin.auth.admin.deleteUser(targetProfileId);
      return NextResponse.json({ error: "Gagal membuat profil." }, { status: 500 });
    }

    const { error: linkInsertError } = await admin.from("wallet_links").insert({
      profile_id: targetProfileId,
      wallet_address: walletAddress,
      provider: provider ?? "other"
    });

    if (linkInsertError) {
      await admin.auth.admin.deleteUser(targetProfileId);
      return NextResponse.json({ error: "Gagal menghubungkan wallet." }, { status: 500 });
    }
  }

  // 3. Issue a real Supabase session (sets sb-* cookies on this response)
  // by generating a magic link server-side and immediately consuming it —
  // the browser never sees the link, just the resulting session cookie.
  const { data: userRecord, error: getUserError } = await admin.auth.admin.getUserById(targetProfileId);
  if (getUserError || !userRecord.user?.email) {
    return NextResponse.json({ error: "Gagal mengambil data akun." }, { status: 500 });
  }

  const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: userRecord.user.email
  });

  if (linkError || !linkData.properties?.hashed_token) {
    return NextResponse.json({ error: "Gagal membuat sesi." }, { status: 500 });
  }

  const { data: otpData, error: otpError } = await supabaseServer.auth.verifyOtp({
    type: "magiclink",
    token_hash: linkData.properties.hashed_token
  });

  if (otpError) {
    return NextResponse.json({ error: "Gagal memverifikasi sesi." }, { status: 500 });
  }

  // Browsers pick up the session via the Set-Cookie headers written by
  // supabaseServer above. Non-browser clients (the Android app, in
  // particular — see docs/MOBILE.md) can't use those cookies, so the raw
  // tokens are also returned in the body for `importSession(...)`-style
  // usage with the Supabase Kotlin SDK.
  return NextResponse.json({
    isNewUser,
    session: otpData.session
      ? {
          accessToken: otpData.session.access_token,
          refreshToken: otpData.session.refresh_token,
          expiresAt: otpData.session.expires_at
        }
      : null
  });
}

/**
 * Username/password auth, layered on top of Supabase Auth the same way
 * wallet auth is (see solana-auth.ts's walletShadowEmail): Supabase Auth
 * requires an email identity, so a deterministic, non-guessable-but-not-
 * secret shadow email is derived from the username. Knowing someone's
 * username lets you compute their shadow email (same as knowing a wallet
 * address is public) — that alone doesn't let you log in, you still need
 * the password. Different subdomain (`@user.` vs `@wallet.`) keeps the two
 * auth methods from ever colliding on the same synthetic address.
 *
 * Known limitation: if a profile's `username` is changed later (e.g. via
 * onboarding), the login identity stays tied to the ORIGINAL username used
 * at registration — changing your display username does not change what
 * you type in the password login form. Acceptable for now; revisit if this
 * causes real confusion.
 */
export function usernameShadowEmail(username: string) {
  return `${username.trim().toLowerCase()}@user.solanapasundan.fun`;
}

export function isValidUsername(username: string) {
  return /^[a-z0-9_-]{3,32}$/.test(username);
}

export function isValidPassword(password: string) {
  return password.length >= 8;
}

import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@solana-pasundan/ui", "@solana-pasundan/database"],
  reactStrictMode: true,
  eslint: {
    // See the identical comment in apps/web/next.config.mjs — same
    // recurring OneDrive/pnpm ESLint-config-resolution issue on this
    // workspace, same fix.
    ignoreDuringBuilds: true
  }
};

export default withNextIntl(nextConfig);

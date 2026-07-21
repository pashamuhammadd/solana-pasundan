import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@solana-pasundan/ui", "@solana-pasundan/database"],
  reactStrictMode: true
};

export default withNextIntl(nextConfig);

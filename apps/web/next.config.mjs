import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@solana-pasundan/ui", "@solana-pasundan/database"],
  reactStrictMode: true,
  eslint: {
    // `next build` treats a failed ESLint config load as fatal, which has
    // repeatedly hit this workspace via pnpm's symlinked node_modules not
    // resolving `@solana-pasundan/config/eslint` reliably on OneDrive-synced
    // folders (see docs/ARCHITECTURE.md). TypeScript's own type-check
    // (unaffected by this) still runs and still fails the build on real
    // errors — this only skips ESLint during `build`. Run `pnpm lint`
    // separately (e.g. in an editor or CI where the symlink issue doesn't
    // occur) to keep getting lint feedback.
    ignoreDuringBuilds: true
  }
};

export default withNextIntl(nextConfig);

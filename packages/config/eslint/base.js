/** Shared ESLint config for Solana Pasundan apps/packages. */
module.exports = {
  root: true,
  extends: ["next/core-web-vitals", "prettier"],
  parserOptions: {
    ecmaVersion: "latest",
    sourceType: "module"
  },
  rules: {
    "@next/next/no-html-link-for-pages": "off",
    "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }]
  },
  ignorePatterns: ["node_modules", ".next", "dist"]
};

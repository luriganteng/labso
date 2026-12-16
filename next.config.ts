import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Aplikasi ini hampir seluruhnya dinamis (sesi pengguna, progres, nyawa),
  // jadi Cache Components dimatikan dan rendering memakai model dinamis biasa.
  cacheComponents: false,
  partialPrefetching: false,
  experimental: {
    agentUpgrade: "security",
  },
  serverExternalPackages: ["@libsql/client", "libsql"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

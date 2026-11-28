import type { NextConfig } from "next";

// Every page here reads the session cookie and live wallet data, so Cache Components (static shells) buy nothing.
const nextConfig: NextConfig = {
  // The VPS image ships only .next/standalone (the server plus the packages it really uses), not all of node_modules.
  output: "standalone",
  reactCompiler: true,
  // admin panel uploads: gift animations (max 25 MB), karaoke songs (two tracks up to 30 MB). proxy.ts sees every
  // request first and cuts bodies at 10 MB by default, so both limits must be raised.
  experimental: { serverActions: { bodySizeLimit: "70mb" }, proxyClientMaxBodySize: "70mb" },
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

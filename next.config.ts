import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdf-parse"],
  experimental: {
    serverActions: {
      // Annual account PDFs are uploaded via /api/analyses/.../upload; this covers any remaining actions.
      bodySizeLimit: "26mb",
    },
  },
};

export default nextConfig;

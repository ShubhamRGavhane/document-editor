import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    // Increase API body parser limits for Yjs sync updates
    serverActions: {
      bodySizeLimit: "5mb",
    },
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: process.env.BLOB_PUBLIC_HOST
      ? [
          {
            protocol: "https",
            hostname: process.env.BLOB_PUBLIC_HOST.trim().toLowerCase(),
            pathname: "/salon/media/**",
          },
        ]
      : [],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
};

export default nextConfig;

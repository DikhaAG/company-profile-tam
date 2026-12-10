import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    serverActions: {
      // Images are uploaded as File arguments to Server Actions, whose body defaults to 1 MB.
      // lib/upload.ts accepts files up to 10 MB; the extra room covers form encoding and the other fields.
      bodySizeLimit: "12mb",
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "3000", // Your API port
        pathname: "/api/images/**", // Path to your images served via the API
      },
    ],
  },
};

export default nextConfig;

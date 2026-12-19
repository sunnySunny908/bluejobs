import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ✅ Allows your phone (172.20.10.4) to access the dev server without CORS blocking
  allowedDevOrigins: ['172.20.10.4'],
  serverExternalPackages: ['pdf2json'],
};

export default nextConfig;
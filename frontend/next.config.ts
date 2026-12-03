import type { NextConfig } from "next";

// Where the Express API lives. In dev this proxies /api and /uploads so the
// browser never needs CORS. In production either keep these rewrites (set
// BACKEND_URL) or set NEXT_PUBLIC_API_URL to call the API directly.
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:4000";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` },
      { source: "/uploads/:path*", destination: `${BACKEND_URL}/uploads/:path*` },
    ];
  },
};

export default nextConfig;

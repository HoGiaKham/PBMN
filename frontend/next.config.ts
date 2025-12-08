import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "ads.phanbonmiennam.net", port: "", pathname: "/uploads/**" },
      { protocol: "http", hostname: "localhost", port: "9000", pathname: "/**" },
      { protocol: "https", hostname: "graph.facebook.com", pathname: "/**" },
      { protocol: "https", hostname: "**.fbcdn.net", pathname: "/**" },
      { protocol: "https", hostname: "**.fbsbx.com", pathname: "/**" },
    ],
  },
  // Optimize CSS loading to reduce preload warnings
  experimental: {
    optimizeCss: true,
  },
}

export default nextConfig

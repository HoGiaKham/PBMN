const nextConfig = {
  output: "standalone",
  reactStrictMode: false,

  images: {
    remotePatterns: [
      { protocol: "https", hostname: "ads.phanbonmiennam.net", pathname: "/uploads/**" },
      { protocol: "http", hostname: "localhost", port: "9000", pathname: "/**" },
      { protocol: "https", hostname: "graph.facebook.com", pathname: "/**" },
      { protocol: "https", hostname: "**.fbcdn.net", pathname: "/**" },
      { protocol: "https", hostname: "**.fbsbx.com", pathname: "/**" },
    ],
  },

  /** 👇 moved out of experimental */
  typedRoutes: true,

  experimental: {
    optimizeCss: true,

    serverActions: {
      bodySizeLimit: "4mb",
      allowedOrigins: ["https://ads.phanbonmiennam.net"],
    },
  },
}

export default nextConfig

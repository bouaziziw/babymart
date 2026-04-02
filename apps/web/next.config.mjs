/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "date-fns",
      "lodash",
      "recharts",
      "@radix-ui/react-icons",
    ],
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "babymart.reactbd.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          // MODIFIED: Changed from SAMEORIGIN to ALLOWALL to allow iframe embedding
          {
            key: "X-Frame-Options",
            value: "ALLOWALL",
          },
          // NEW: Added Content-Security-Policy to explicitly allow embedding from your site
          {
            key: "Content-Security-Policy",
            value:
              "frame-ancestors 'self' https://reactbd.com https://www.reactbd.com http://localhost:3000",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "www.babymart.reactbd.com",
          },
        ],
        destination: "https://babymart.reactbd.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;

/** @type {import('next').NextConfig} */

// When images are served straight from object storage (S3_PUBLIC_URL set),
// allow next/image to load them from that host.
const publicMediaHost = (() => {
  try {
    const base = process.env.NEON_STORAGE_PUBLIC_URL || process.env.S3_PUBLIC_URL;
    return base ? new URL(base).hostname : null;
  } catch {
    return null;
  }
})();

const nextConfig = {
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  experimental: {
    // Tree-shake the big animation/icon packages in client bundles.
    optimizePackageImports: ["framer-motion"],
  },
  images: publicMediaHost
    ? {
        remotePatterns: [{ protocol: "https", hostname: publicMediaHost }],
        formats: ["image/avif", "image/webp"],
      }
    : { formats: ["image/avif", "image/webp"] },
  async redirects() {
    return [{ source: "/food/:path*", destination: "/mandis/:path*", permanent: false }];
  },
};

export default nextConfig;

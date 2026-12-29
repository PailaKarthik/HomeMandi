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
  // Serve optimized images in the smallest format the browser accepts,
  // cached for 60 days — important on slow networks.
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 60,
    ...(publicMediaHost
      ? { remotePatterns: [{ protocol: "https", hostname: publicMediaHost }] }
      : {}),
  },
  async redirects() {
    return [{ source: "/food/:path*", destination: "/mandis/:path*", permanent: false }];
  },
};

export default nextConfig;

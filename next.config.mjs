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
  images: publicMediaHost
    ? { remotePatterns: [{ protocol: "https", hostname: publicMediaHost }] }
    : undefined,
  async redirects() {
    return [{ source: "/food/:path*", destination: "/mandis/:path*", permanent: false }];
  },
};

export default nextConfig;

/** @type {import('next').NextConfig} */

// When images are served straight from object storage (S3_PUBLIC_URL set),
// allow next/image to load them from that host.
const publicMediaHost = (() => {
  try {
    return process.env.S3_PUBLIC_URL ? new URL(process.env.S3_PUBLIC_URL).hostname : null;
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

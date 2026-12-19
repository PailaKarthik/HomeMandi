/** @type {import('next').NextConfig} */
const nextConfig = {
  // Demo-only project: no backend connections, everything is static/mock
  // data — so it deploys cleanly to Vercel serverless/edge with no
  // long-running server that could sleep or time out.
  reactStrictMode: true,
  async redirects() {
    return [{ source: "/food/:path*", destination: "/mandis/:path*", permanent: false }];
  },
};

export default nextConfig;

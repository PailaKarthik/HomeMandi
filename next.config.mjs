/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [{ source: "/food/:path*", destination: "/mandis/:path*", permanent: false }];
  },
};

export default nextConfig;

/** @type {import('next').NextConfig} */
const backendUrl =
  process.env.BACKEND_URL || 'https://mini-outreach-platform-production.up.railway.app';

const nextConfig = {
  output: 'standalone',
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${backendUrl.replace(/\/$/, '')}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;

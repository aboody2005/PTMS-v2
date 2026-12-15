/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {},
  transpilePackages: ['xlsx', 'exceljs'],
  experimental: {
    optimizePackageImports: ['lucide-react', 'date-fns', 'chart.js', 'react-chartjs-2'],
  },
  logging: {
    incomingRequests: false,
  },

  /**
   * Security Headers
   * Applied to all routes. These are the minimal recommended headers for
   * a Next.js application that does not use iframes or cross-origin resources.
   */
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            // Prevent MIME-type sniffing
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            // Prevent clickjacking by disallowing the page in frames
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            // Enable the browser's XSS filter
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            // Control how much referrer information is sent
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            // Restrict access to browser features
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(self), interest-cohort=()',
          },
        ],
      },
    ];
  },
};

export default nextConfig;

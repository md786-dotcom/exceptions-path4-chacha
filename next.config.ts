import type { NextConfig } from 'next';

export default {
  poweredByHeader: false,
  // The Content-Security-Policy needs a fresh nonce per request, so it is set in proxy.ts.
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        // Tracking numbers are in URLs, so never pass them to other sites.
        { key: 'Referrer-Policy', value: 'same-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
      ],
    },
  ],
} satisfies NextConfig;

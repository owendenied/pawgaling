import type { NextConfig } from "next";

// On every response. When two rules set the same header, the later rule
// wins, so the /sw.js and /s/ rules below keep their own values.
const securityHeaders = [
  // No other site may show Pawgaling in a frame (clickjacking). The CSP
  // directive is the current way; X-Frame-Options covers older browsers.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  // Files are only ever read as the type the server says.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Other sites see only "pawgaling…", never the page or its query.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The camera and microphone (video and voice notes) only for our own
  // pages, and no location at all.
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(self), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  // Don't tell every visitor which framework serves the site.
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // Browsers must always get the latest service worker, and it may
        // only load scripts from this site.
        source: "/sw.js",
        headers: [
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Content-Security-Policy",
            value: "default-src 'self'; script-src 'self'",
          },
        ],
      },
      {
        // Share links carry their token in the path: it must never reach
        // another site in a Referer, and they stay out of search results.
        // The shared page and PDF also set these themselves.
        source: "/s/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default nextConfig;

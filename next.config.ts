import type { NextConfig } from "next";

// On every response. When two rules set the same header, the later rule
// wins, so the /sw.js and /s/ rules below keep their own values.
const securityHeaders = [
  // No other site may show Pawgaling in a frame (clickjacking). The CSP
  // directive is the current way; X-Frame-Options covers older browsers.
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
  },
  // Enforce HTTPS for one year on deployed origins.
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  },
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
        // another site in a Referer, stay cached after revocation, or be indexed.
        // The shared page and PDF also set these themselves.
        source: "/s/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      {
        // Auth callback and confirmation routes carry one-time codes/tokens in
        // query params and set session cookies.
        source: "/auth/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
};

export default nextConfig;

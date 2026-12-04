import { expect, test } from "@playwright/test";

const SECURITY_HEADERS = {
  "x-frame-options": "DENY",
  "content-security-policy":
    "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(self), microphone=(self), geolocation=()",
};

test.describe("headers", () => {
  // They come from the server, the same for every browser, so desktop
  // Chrome checks them once.
  test.skip(
    ({ browserName, isMobile }) => browserName !== "chromium" || isMobile,
  );

  test("every route sends the security headers", async ({ request }) => {
    for (const path of [
      "/",
      "/home",
      "/sign-in",
      "/check",
      "/privacy",
      "/manifest.webmanifest",
      "/no-such-page",
    ]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.headers(), path).toMatchObject(SECURITY_HEADERS);
      expect(response.headers(), path).not.toHaveProperty("x-powered-by");
    }
  });

  test("the service worker keeps its own script policy", async ({
    request,
  }) => {
    const response = await request.get("/sw.js");
    expect(response.headers()).toMatchObject({
      ...SECURITY_HEADERS,
      "content-type": "application/javascript; charset=utf-8",
      "cache-control": "no-cache, no-store, must-revalidate",
      "content-security-policy": "default-src 'self'; script-src 'self'",
    });
  });

  test("share links never send their token to another site", async ({
    request,
  }) => {
    for (const path of ["/s/not-a-token", "/s/not-a-token/pdf"]) {
      const response = await request.get(path);
      expect(response.headers(), path).toMatchObject({
        ...SECURITY_HEADERS,
        "cache-control": "private, no-store",
        "referrer-policy": "no-referrer",
        "x-robots-tag": "noindex, nofollow",
      });
    }
  });
});

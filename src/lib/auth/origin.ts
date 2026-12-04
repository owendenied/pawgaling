import "server-only";

import { headers } from "next/headers";

const LOCAL_FALLBACK = "http://localhost:3000";

function parseOrigin(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.origin === "null") return null;
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * Returns the canonical site origin for building auth redirect links and
 * share URLs. In production, a configured `NEXT_PUBLIC_SITE_URL` always wins
 * over request headers so a spoofed `Origin` or `Host` header can never
 * steer links to another site.
 *
 * @param fallbackOrigin - Optional request origin for local dev or previews
 *   when `NEXT_PUBLIC_SITE_URL` is unset.
 * @returns An `http://` or `https://` origin with no trailing slash.
 */
export async function trustedSiteOrigin(
  fallbackOrigin?: string | null,
): Promise<string> {
  const configured = parseOrigin(process.env.NEXT_PUBLIC_SITE_URL?.trim());
  if (configured && process.env.NODE_ENV === "production") {
    return configured;
  }
  const headerOrigin = parseOrigin((await headers()).get("origin"));
  return (
    headerOrigin ?? parseOrigin(fallbackOrigin) ?? configured ?? LOCAL_FALLBACK
  );
}

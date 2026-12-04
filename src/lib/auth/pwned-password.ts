import "server-only";

import { createHash } from "node:crypto";

const HIBP_RANGE_URL = "https://api.pwnedpasswords.com/range/";
const TIMEOUT_MS = 2_500;

/**
 * Checks whether a password appears in known public data breaches using the
 * Have I Been Pwned k-Anonymity API. Only the first 5 hex characters of the
 * password's SHA-1 hash leave the server, with response padding enabled so
 * response size cannot leak matches. Fails open (returns `false`) on network
 * errors or timeouts so an outage never blocks sign-up or password resets.
 *
 * @param password - The candidate password.
 * @param fetchImpl - Optional fetch implementation for unit tests.
 * @returns True only when the password is confirmed in a public breach list.
 */
export async function isLeakedPassword(
  password: string,
  fetchImpl?: typeof fetch,
): Promise<boolean> {
  // Never hit external networks during automated unit test runs unless mocked.
  if (!fetchImpl && process.env.VITEST) return false;

  const sha1 = createHash("sha1")
    .update(password, "utf8")
    .digest("hex")
    .toUpperCase();
  const prefix = sha1.slice(0, 5);
  const suffix = sha1.slice(5);

  try {
    const runFetch = fetchImpl ?? fetch;
    const response = await runFetch(`${HIBP_RANGE_URL}${prefix}`, {
      headers: {
        "Add-Padding": "true",
        "User-Agent": "Pawgaling",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return false;

    const body = await response.text();
    for (const line of body.split(/\r?\n/)) {
      const [candidate, rawCount] = line.split(":");
      if (candidate?.trim().toUpperCase() !== suffix) continue;
      const count = Number.parseInt(rawCount?.trim() ?? "0", 10);
      return Number.isFinite(count) && count > 0;
    }
    return false;
  } catch {
    return false;
  }
}

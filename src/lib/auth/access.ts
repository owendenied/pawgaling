/** Set by "Try with a sample pet": the sample pets, with nothing saved. */
export const DEMO_COOKIE = "pawgaling-demo";

/**
 * Who is using the app:
 * - `owner`: signed in; screens read and save their own data
 * - `demo`: the sample pets, either because the visitor chose the demo
 *   or because this copy of the app has no Supabase (`no-backend`, as in
 *   CI and before setup)
 */
export type Viewer =
  | {
      kind: "owner";
      userId: string;
      email: string | null;
      /** From the sign-in profile (e.g. Google), for greetings only. */
      firstName: string | null;
    }
  | { kind: "demo"; reason: "chosen" | "no-backend" };

/**
 * The first name in a sign-in profile, for greetings. Google sign-ins
 * carry a full name; email sign-ups have none.
 *
 * @param metadata - The token's `user_metadata`.
 * @returns The first word of the name, or null when there's no name.
 */
export function firstNameFrom(metadata: unknown): string | null {
  if (typeof metadata !== "object" || metadata === null) return null;
  const record = metadata as Record<string, unknown>;
  for (const key of ["given_name", "full_name", "name"]) {
    const value = record[key];
    if (typeof value === "string") {
      const first = value.trim().split(/\s+/)[0];
      if (first) return first.slice(0, 30);
    }
  }
  return null;
}

/**
 * Decides who is using the app. A signed-in owner always wins over the
 * demo cookie, so signing in never shows sample data.
 *
 * @param input.configured - Whether Supabase is set up.
 * @param input.claims - The verified token claims, or null when signed out.
 * @param input.demoCookie - Whether the demo cookie is set.
 * @returns The viewer, or null when the visitor must sign in first.
 */
export function resolveViewer(input: {
  configured: boolean;
  claims: { sub: string; email?: string; user_metadata?: unknown } | null;
  demoCookie: boolean;
}): Viewer | null {
  if (!input.configured) return { kind: "demo", reason: "no-backend" };
  if (input.claims) {
    return {
      kind: "owner",
      userId: input.claims.sub,
      email: input.claims.email ?? null,
      firstName: firstNameFrom(input.claims.user_metadata),
    };
  }
  return input.demoCookie ? { kind: "demo", reason: "chosen" } : null;
}

// The signed-in app: everything in src/app/(app) and onboarding. The
// (app) layout checks again, so a screen missing here still can't leak.
const PROTECTED_PREFIXES = [
  "/home",
  "/journal",
  "/check",
  "/records",
  "/recovery",
  "/settings",
  "/summary",
  "/design",
  "/onboarding",
  "/consent",
];

// Screens for signed-out visitors. /reset-password isn't one: a reset
// link signs the owner in to reach it.
const AUTH_PATHS = ["/sign-in", "/sign-up", "/forgot-password"];

function matches(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/** True for screens that need an account or the demo. */
export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => matches(pathname, prefix));
}

/** True for the sign-in, sign-up and forgot-password screens. */
export function isAuthPath(pathname: string): boolean {
  return AUTH_PATHS.some((path) => matches(pathname, path));
}

// Only used to resolve `next` the way a browser would; never visited.
const PLACEHOLDER_ORIGIN = "https://pawgaling.invalid";

/**
 * Makes a `next` parameter safe to redirect to after signing in: only a
 * path on this site, never another site (an open redirect).
 *
 * @param next - The requested path, e.g. "/records?pet=…".
 * @param fallback - Where to go when `next` is missing or unsafe.
 * @returns The path, query and hash of `next`, starting with a single "/".
 */
export function safeNext(
  next: string | null | undefined,
  fallback: string,
): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return fallback;
  // Browsers drop tabs and newlines from URLs, so "/\t/evil.example"
  // becomes "//evil.example", another site. A real path never has
  // whitespace or control characters, so any of them is refused.
  if (/[\s\p{Cc}]/u.test(next)) return fallback;
  // Backslashes are read as slashes by browsers ("/\evil.example").
  if (next.includes("\\")) return fallback;
  // Resolve it as a browser would, and keep it only if it stays here.
  let url: URL;
  try {
    url = new URL(next, PLACEHOLDER_ORIGIN);
  } catch {
    return fallback;
  }
  if (url.origin !== PLACEHOLDER_ORIGIN) return fallback;
  return `${url.pathname}${url.search}${url.hash}`;
}

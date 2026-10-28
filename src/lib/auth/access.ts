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
  | { kind: "owner"; userId: string; email: string | null }
  | { kind: "demo"; reason: "chosen" | "no-backend" };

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
  claims: { sub: string; email?: string } | null;
  demoCookie: boolean;
}): Viewer | null {
  if (!input.configured) return { kind: "demo", reason: "no-backend" };
  if (input.claims) {
    return {
      kind: "owner",
      userId: input.claims.sub,
      email: input.claims.email ?? null,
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
];

const AUTH_PATHS = ["/sign-in", "/sign-up"];

function matches(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/** True for screens that need an account or the demo. */
export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => matches(pathname, prefix));
}

/** True for the sign-in and sign-up screens. */
export function isAuthPath(pathname: string): boolean {
  return AUTH_PATHS.some((path) => matches(pathname, path));
}

/**
 * Makes a `next` parameter safe to redirect to after signing in: only a
 * path on this site, never another site (an open redirect).
 *
 * @param next - The requested path, e.g. "/records?pet=…".
 * @param fallback - Where to go when `next` is missing or unsafe.
 * @returns A path starting with a single "/".
 */
export function safeNext(
  next: string | null | undefined,
  fallback: string,
): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return fallback;
  // Backslashes are read as slashes by browsers ("/\evil.example").
  if (next.includes("\\")) return fallback;
  return next;
}

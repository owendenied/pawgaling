import { NextResponse, type NextRequest } from "next/server";

import {
  DEMO_COOKIE,
  isAuthPath,
  isProtectedPath,
  resolveViewer,
} from "@/lib/auth/access";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Runs before every page and route handler. It keeps the owner's Supabase
 * session fresh, sends signed-out visitors to sign in before any app
 * screen, and sends signed-in owners past the sign-in screens and the
 * landing page, straight to Home. (Next.js 16 calls this file proxy.ts;
 * it was middleware.ts before.)
 *
 * This is a quick first check. The (app) layout checks again on the
 * server, and row-level security guards the data itself.
 */
export async function proxy(request: NextRequest) {
  const { response, claims } = await updateSession(request);
  const viewer = resolveViewer({
    configured: isSupabaseConfigured(),
    claims,
    demoCookie: request.cookies.get(DEMO_COOKIE)?.value === "1",
  });
  const { pathname, search } = request.nextUrl;

  if (!viewer && isProtectedPath(pathname)) {
    const signIn = new URL("/sign-in", request.url);
    signIn.searchParams.set("next", `${pathname}${search}`);
    return redirectKeepingSession(response, signIn);
  }
  // The landing page is for visitors; an owner who opens the site, or
  // its icon on their Home Screen, goes to their pet.
  if (viewer?.kind === "owner" && (isAuthPath(pathname) || pathname === "/")) {
    return redirectKeepingSession(response, new URL("/home", request.url));
  }
  return response;
}

// A redirect must carry the refreshed session cookies and the no-cache
// headers from updateSession, or the browser keeps the expired token.
function redirectKeepingSession(from: NextResponse, to: URL): NextResponse {
  const redirect = NextResponse.redirect(to);
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = from.headers.get(header);
    if (value) redirect.headers.set(header, value);
  }
  return redirect;
}

export const config = {
  matcher: [
    // Everything except build assets, static files, the service worker
    // and Inngest's calls, which carry no session to refresh.
    "/((?!_next/static|_next/image|favicon.ico|sw\\.js|draco/|api/inngest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|glb|riv|mp4|webm|m4a|wasm|webmanifest)$).*)",
  ],
};

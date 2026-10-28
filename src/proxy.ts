import type { NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/proxy";

/**
 * Runs before every page and route handler: keeps the owner's Supabase
 * session fresh. (Next.js 16 calls this file proxy.ts; it was
 * middleware.ts before.)
 */
export async function proxy(request: NextRequest) {
  const { response } = await updateSession(request);
  return response;
}

export const config = {
  matcher: [
    // Everything except build assets and static files.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|riv|webmanifest)$).*)",
  ],
};

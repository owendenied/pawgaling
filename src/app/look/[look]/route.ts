import { NextResponse, type NextRequest } from "next/server";

import { trustedSiteOrigin } from "@/lib/auth/origin";
import { LOOK_COOKIE, parseLook } from "@/lib/design/look";

// Half a year: long enough to live with the new look while it's built.
const MAX_AGE_SECONDS = 60 * 60 * 24 * 180;

/**
 * Switches the signed-in app's look and opens Today: `/look/lambing` for
 * the new look, `/look/classic` (or any other name) for the released one.
 * The cookie only changes how screens are drawn, never what they show.
 */
export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/look/[look]">,
) {
  const look = parseLook((await ctx.params).look);
  const baseOrigin = await trustedSiteOrigin(request.nextUrl.origin);
  const response = NextResponse.redirect(new URL("/home", baseOrigin));
  response.cookies.set(LOOK_COOKIE, look, {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: MAX_AGE_SECONDS,
  });
  return response;
}

import "server-only";

import { cookies } from "next/headers";

import { LOOK_COOKIE, parseLook, type Look } from "./look";

/**
 * The look the signed-in app renders in for this viewer, from the look
 * cookie (set by visiting `/look/lambing` or `/look/classic`).
 *
 * @returns "classic" unless the viewer switched to the new look.
 */
export async function getLook(): Promise<Look> {
  return parseLook((await cookies()).get(LOOK_COOKIE)?.value);
}

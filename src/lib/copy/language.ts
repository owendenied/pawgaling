import "server-only";

import { cookies } from "next/headers";

import { LANGUAGE_COOKIE, parseLanguage, type Language } from "./touches";

/**
 * The language the viewer picked in Settings, for text rendered on the
 * server. The setting itself lives in the browser; it mirrors itself to
 * a cookie so the first render already matches and nothing flickers.
 *
 * @returns "english" when Filipino touches are off; otherwise "taglish",
 *   the default, including when the cookie is missing or unknown.
 */
export async function getLanguage(): Promise<Language> {
  return parseLanguage((await cookies()).get(LANGUAGE_COOKIE)?.value);
}

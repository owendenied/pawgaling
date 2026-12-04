/*
 * The signed-in app is being redesigned screen by screen. While that
 * happens, the new look ("Lambing": the pet's portrait on warm paper)
 * sits behind a cookie, so the released app keeps the classic look until
 * every screen is ready.
 */

/** The looks the signed-in app can wear. */
export const LOOKS = ["classic", "lambing"] as const;
export type Look = (typeof LOOKS)[number];

/** The cookie that holds the viewer's look. */
export const LOOK_COOKIE = "pawgaling-look";

/**
 * Reads a look from a cookie or URL value.
 *
 * @param value - The raw value, if any.
 * @returns "lambing" only when asked for by name; "classic" otherwise.
 */
export function parseLook(value: string | undefined): Look {
  return value === "lambing" ? "lambing" : "classic";
}

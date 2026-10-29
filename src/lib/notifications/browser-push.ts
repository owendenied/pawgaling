/*
 * Browser-side helpers for turning push on. Kept apart from the component
 * so they can be tested without a browser.
 */

/**
 * Turns the VAPID public key (base64url, as web-push prints it) into the
 * bytes `pushManager.subscribe` wants.
 *
 * @param key - NEXT_PUBLIC_VAPID_PUBLIC_KEY.
 * @returns The key's bytes.
 */
export function vapidKeyBytes(key: string): Uint8Array<ArrayBuffer> {
  const base64 = (key + "=".repeat((4 - (key.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const text = atob(base64);
  const bytes = new Uint8Array(text.length);
  for (let index = 0; index < text.length; index += 1) {
    bytes[index] = text.charCodeAt(index);
  }
  return bytes;
}

/**
 * Whether this is an iPhone or iPad browser tab rather than the app added
 * to the Home Screen. Apple only allows push in the Home Screen app.
 *
 * @param userAgent - navigator.userAgent.
 * @param maxTouchPoints - navigator.maxTouchPoints; iPads report a Mac.
 * @param standalone - Whether the page runs as an installed app.
 * @returns True when the owner should add Pawgaling to the Home Screen first.
 */
export function needsHomeScreen(
  userAgent: string,
  maxTouchPoints: number,
  standalone: boolean,
): boolean {
  const apple =
    /iPhone|iPad|iPod/.test(userAgent) ||
    (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  return apple && !standalone;
}

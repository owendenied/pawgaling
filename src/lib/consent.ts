/**
 * The version of the consent screen's wording (the date it last changed).
 * Change it whenever the wording changes: owners who agreed to an older
 * version are asked again before their next upload (see
 * `hasCurrentConsent` in consent-status.ts).
 */
export const CONSENT_VERSION = "2026-10-04";

/**
 * Where to send an owner who must agree to the current consent first:
 * the consent screen, which returns to `next` afterwards.
 *
 * @param next - The path to come back to, e.g. "/check?pet=…".
 * @returns The consent screen's path.
 */
export function consentHref(next: string): string {
  return `/consent?next=${encodeURIComponent(next)}`;
}

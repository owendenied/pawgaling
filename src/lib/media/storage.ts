/** The private bucket for every pet photo, clip, voice note and card. */
export const PET_MEDIA_BUCKET = "pet-media";

/**
 * The folder for an owner's pet photos. Storage policies only let owners
 * reach paths that start with their own id.
 *
 * @param ownerId - The owner's user id.
 * @returns The folder, ending in a slash.
 */
export function photoFolder(ownerId: string): string {
  return `${ownerId}/photos/`;
}

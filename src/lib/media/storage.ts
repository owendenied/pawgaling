/** The private bucket for every pet photo, clip, voice note and card. */
export const PET_MEDIA_BUCKET = "pet-media";

/** Pet photos (onboarding) and vaccine card photos each get a folder. */
export type PhotoFolder = "photos" | "cards";

/**
 * The folder for an owner's pet photos or card photos. Storage policies
 * only let owners reach paths that start with their own id.
 *
 * @param ownerId - The owner's user id.
 * @param folder - Which kind of photo; pet photos by default.
 * @returns The folder, ending in a slash.
 */
export function photoFolder(
  ownerId: string,
  folder: PhotoFolder = "photos",
): string {
  return `${ownerId}/${folder}/`;
}

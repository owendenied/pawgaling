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

/**
 * The folder for an owner's symptom-check clips, photos and voice notes.
 *
 * @param ownerId - The owner's user id.
 * @returns The folder, ending in a slash.
 */
export function checkFolder(ownerId: string): string {
  return `${ownerId}/checks/`;
}

/**
 * The file types the app uploads, with the extension each is saved under.
 * They match the bucket's allowed types (see docs/database.md#storage).
 */
export const UPLOAD_TYPES = {
  "image/jpeg": "jpg",
  "video/mp4": "mp4",
  "audio/webm": "webm",
  "audio/mp4": "m4a",
  "audio/ogg": "ogg",
} as const;
export type UploadType = keyof typeof UPLOAD_TYPES;

/**
 * The upload type for a file, without codec details: browsers record
 * voice notes as e.g. "audio/webm;codecs=opus".
 *
 * @param mimeType - The file's type as the browser reports it.
 * @returns The matching upload type, or null when the bucket won't take it.
 */
export function uploadType(mimeType: string): UploadType | null {
  const base = mimeType.split(";")[0].trim().toLowerCase();
  return base in UPLOAD_TYPES ? (base as UploadType) : null;
}

/**
 * The type a saved file was uploaded as, from the extension the server
 * gave it.
 *
 * @param path - A storage path, e.g. "{owner}/checks/{uuid}.mp4".
 * @returns The upload type, or null for an extension the app never uses.
 */
export function typeOfPath(path: string): UploadType | null {
  const extension = path.slice(path.lastIndexOf(".") + 1).toLowerCase();
  const match = Object.entries(UPLOAD_TYPES).find(
    ([, saved]) => saved === extension,
  );
  return match ? (match[0] as UploadType) : null;
}

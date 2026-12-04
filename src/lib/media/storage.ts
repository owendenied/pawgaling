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

export type StorageFolder = "photos" | "checks" | "cards";

const IMAGE_FILE = /^[A-Za-z0-9_-]+\.jpg$/i;
const CHECK_FILE = /^[A-Za-z0-9_-]+\.(?:jpg|mp4|webm|m4a|ogg)$/i;

/**
 * Checks that `path` is a single safe file directly inside `{ownerId}/{folder}/`
 * with an allowed extension for that folder. Blocks `..` traversal, nested
 * slashes, newlines, query strings, and cross-folder references.
 *
 * @param ownerId - The signed-in owner's user id.
 * @param folder - Expected folder (`photos`, `checks`, or `cards`).
 * @param path - Candidate storage path from the browser or database.
 * @returns True only when `path` strictly belongs to that owner and folder.
 */
export function isOwnedStoragePath(
  ownerId: string,
  folder: StorageFolder,
  path: string,
): boolean {
  if (!ownerId || path.length === 0 || path.length > 200) return false;
  const parts = path.split("/");
  if (parts.length !== 3 || parts[0] !== ownerId || parts[1] !== folder) {
    return false;
  }
  const filePattern = folder === "checks" ? CHECK_FILE : IMAGE_FILE;
  return filePattern.test(parts[2]);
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

/** Longest side after resizing: plenty for traits, small enough to upload fast. */
const MAX_SIDE = 1024;
export const MAX_PHOTO_BYTES = 15 * 1024 * 1024;

export type PhotoProblem = "not-image" | "too-big" | "unreadable";

export class PhotoError extends Error {
  constructor(readonly problem: PhotoProblem) {
    super(`Photo can't be used: ${problem}`);
  }
}

/**
 * Re-encodes a photo in the browser before it's shown or uploaded. It
 * scales the photo down to at most 1024 px on the longest side (or
 * `maxSide`) and saves it as JPEG. Re-encoding drops every bit of
 * metadata, including where the photo was taken, as the consent screen
 * promises.
 *
 * @param file - The file the owner picked.
 * @param maxSide - The longest side in pixels; larger for card photos,
 *   whose small handwriting must stay readable.
 * @returns The cleaned JPEG.
 * @throws PhotoError when the file isn't an image, is too big, or can't be read.
 */
export async function preparePhoto(
  file: File,
  maxSide: number = MAX_SIDE,
): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new PhotoError("not-image");
  if (file.size > MAX_PHOTO_BYTES) throw new PhotoError("too-big");

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new PhotoError("unreadable");
  }

  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85),
  );
  if (!blob) throw new PhotoError("unreadable");
  return blob;
}

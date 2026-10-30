import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { MediaKind } from "@/lib/types/media";

import { PET_MEDIA_BUCKET, typeOfPath, type UploadType } from "./storage";

/**
 * Reads saved files from the private bucket as the signed-in owner, so
 * storage policies apply, for sending to Gemini inline. They were capped
 * and compressed before upload, so they fit in one request.
 *
 * @param media - Files from a check or check-in.
 * @returns Each file's kind, type and bytes, in the same order.
 * @throws Error when a file can't be read or has an unknown type.
 */
export async function readStoredFiles(
  media: readonly { kind: MediaKind; path: string }[],
): Promise<{ kind: MediaKind; type: UploadType; bytes: Uint8Array }[]> {
  const supabase = await createClient();
  return Promise.all(
    media.map(async ({ kind, path }) => {
      const type = typeOfPath(path);
      const { data, error } = await supabase.storage
        .from(PET_MEDIA_BUCKET)
        .download(path);
      if (error || !type) throw new Error(`Couldn't read ${path}`);
      return { kind, type, bytes: new Uint8Array(await data.arrayBuffer()) };
    }),
  );
}

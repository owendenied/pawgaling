import "server-only";

import { cache } from "react";

import { requireViewer } from "@/lib/auth/viewer";
import { PET_MEDIA_BUCKET } from "@/lib/media/storage";
import { createClient } from "@/lib/supabase/server";
import type { Pet } from "@/lib/types/pet";

// Long enough for a sitting with the app open; every page load makes
// fresh links, so nothing needs to renew one in the browser.
const PHOTO_URL_SECONDS = 60 * 60;

/**
 * Signs a set of photo paths in one request. Cached for the length of a
 * server render, so the layout and the page share one round trip.
 *
 * @param joined - The storage paths, joined with newlines (a plain string
 *   so React can match repeat calls).
 * @returns A link per path; empty when signing fails.
 */
const signPhotoPaths = cache(
  async (joined: string): Promise<Record<string, string>> => {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase.storage
        .from(PET_MEDIA_BUCKET)
        .createSignedUrls(joined.split("\n"), PHOTO_URL_SECONDS);
      if (error || !data) return {};
      return Object.fromEntries(
        data.flatMap(({ path, signedUrl }) =>
          path && signedUrl ? [[path, signedUrl]] : [],
        ),
      );
    } catch {
      // A missing photo is never worth a broken page: the silhouette
      // stands in.
      return {};
    }
  },
);

/**
 * Short-lived links to the pets' photos, which live in the private
 * bucket. Links stay on the page they were made for: never put one in
 * browser storage or in a URL.
 *
 * @param pets - The viewer's pets, from `getPets`.
 * @returns A link per pet id. Pets without a photo, the demo's sample
 *   pets and photos whose link couldn't be made are left out, and the
 *   screen shows the pet's silhouette instead.
 */
export async function getPetPhotoUrls(
  pets: readonly Pet[],
): Promise<Record<string, string>> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo") return {};

  const withPhoto = pets.filter((pet) => pet.photoPath !== null);
  if (withPhoto.length === 0) return {};

  const paths = [...new Set(withPhoto.map((pet) => pet.photoPath as string))];
  const links = await signPhotoPaths(paths.sort().join("\n"));
  return Object.fromEntries(
    withPhoto.flatMap((pet) => {
      const link = links[pet.photoPath as string];
      return link ? [[pet.id, link]] : [];
    }),
  );
}

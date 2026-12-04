import { MOCK_IDS } from "./ids";

/**
 * The sample checks' and check-ins' clips, by their made-up storage path.
 * They're synthetic test clips (no real pets, people or homes) served
 * from `public/demo`, so the demo's video moments and the recovery's
 * "then and now" can play. Every other sample file has no clip.
 */
const DEMO_CLIPS: Readonly<Record<string, string>> = {
  "mock/bantay/limp.mp4": "/demo/bantay-limp.mp4",
  "mock/bantay/check-in-1.mp4": "/demo/bantay-check-in-1.mp4",
  "mock/mingming/sneeze.mp4": "/demo/mingming-sneeze.mp4",
};

/**
 * Finds the public clip for one of the sample data's files.
 *
 * @param path - The sample file's made-up storage path.
 * @returns The clip's URL, or null when the demo has no file for it.
 */
export function demoMediaUrl(path: string): string | null {
  return DEMO_CLIPS[path] ?? null;
}

/**
 * The sample pets' profile photos, by pet id: stills from the same
 * synthetic test clips, so Home's wall shows the pet the demo's checks
 * are about. Kept apart from `getPetPhotoUrls` so the sidebar and top
 * bar keep the drawn portraits they show for every sample pet.
 */
const DEMO_PET_PHOTOS: Readonly<Record<string, string>> = {
  [MOCK_IDS.pets.bantay]: "/demo/bantay-photo.jpg",
  [MOCK_IDS.pets.mingming]: "/demo/mingming-photo.jpg",
};

/**
 * Finds the public profile photo for one of the sample pets.
 *
 * @param petId - The sample pet's id.
 * @returns The photo's URL, or null for any other pet.
 */
export function demoPetPhotoUrl(petId: string): string | null {
  return DEMO_PET_PHOTOS[petId] ?? null;
}

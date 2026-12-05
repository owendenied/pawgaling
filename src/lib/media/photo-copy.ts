import type { PhotoProblem } from "./prepare-photo";

/**
 * What to tell the owner when `preparePhoto` can't use the file they
 * picked. Shared by every screen that takes a photo, so they all say it
 * the same way.
 */
export const PHOTO_PROBLEM_TEXT: Readonly<Record<PhotoProblem, string>> = {
  "not-image": "That file isn't a photo. Choose a JPG or PNG.",
  "too-big": "That photo is over 15 MB. Choose a smaller one.",
  unreadable: "We couldn't open that photo. Try a JPG or PNG.",
};

/**
 * The reminder shown wherever the owner picks the pet's profile photo:
 * onboarding's photo step and the avatar editor in Settings.
 */
export const PET_PHOTO_HINT =
  "Just your pet, in good light, facing the camera. No people's faces.";

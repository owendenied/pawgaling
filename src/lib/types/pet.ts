import { z } from "zod";

import {
  dateSchema,
  dateTimeSchema,
  idSchema,
  speciesSchema,
  storagePathSchema,
} from "./common";

const hexColorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Use a 6-digit hex color like #C68642");

/**
 * A trait variant number. Only a few variants exist at first, but more can
 * be added later, so any whole number is valid data and the avatar falls
 * back to variant 0 for numbers it doesn't know yet.
 */
const variantSchema = z.number().int().min(0);

export const AVATAR_PATTERNS = { solid: 0, patches: 1, tabby: 2 } as const;
export const AVATAR_BUILDS = { small: 0, medium: 1, large: 2 } as const;

/**
 * How a pet's avatar looks, as picked from its photo and adjusted by the
 * owner. Species lives on the pet itself; the avatar gets both.
 */
export const avatarTraitsSchema = z.object({
  coatPrimary: hexColorSchema,
  coatSecondary: hexColorSchema,
  /** 0 solid, 1 patches, 2 tabby. */
  pattern: variantSchema,
  /** 0 or 1 for now: two ear shapes per species. */
  ears: variantSchema,
  /** 0 or 1 for now: two tail types per species. */
  tail: variantSchema,
  /** 0 small, 1 medium, 2 large. */
  build: variantSchema,
});
export type AvatarTraits = z.infer<typeof avatarTraitsSchema>;

export const petSexSchema = z.enum(["male", "female", "unknown"]);

export const petSchema = z.object({
  id: idSchema,
  name: z.string().trim().min(1).max(40),
  species: speciesSchema,
  /** As the owner names it, e.g. "Aspin" or "Shih Tzu". */
  breed: z.string().trim().min(1).max(60),
  /**
   * Aspins, Puspins and other mixes: the AI must not assume any
   * breed-specific risks for them.
   */
  isMixedBreed: z.boolean(),
  /** An estimate is fine; triage only needs the pet's rough age. */
  birthDate: dateSchema,
  sex: petSexSchema,
  weightKg: z.number().positive().max(150).nullable(),
  photoPath: storagePathSchema.nullable(),
  traits: avatarTraitsSchema,
  createdAt: dateTimeSchema,
});
export type Pet = z.infer<typeof petSchema>;

/**
 * What onboarding sends to save a new pet. The server adds the owner and
 * checks that the photo sits in the owner's folder.
 */
export const newPetSchema = petSchema.pick({
  name: true,
  species: true,
  breed: true,
  isMixedBreed: true,
  birthDate: true,
  sex: true,
  weightKg: true,
  photoPath: true,
  traits: true,
});
export type NewPet = z.infer<typeof newPetSchema>;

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

export const AVATAR_PATTERNS = {
  solid: 0,
  patches: 1,
  tabby: 2,
  brindle: 3,
  merle: 4,
  tuxedo: 5,
  pointed: 6,
  calico: 7,
  saddle: 8,
  spotted: 9,
  mask: 10,
  custom: 11,
} as const;
export const AVATAR_BUILDS = { small: 0, medium: 1, large: 2 } as const;
export const AVATAR_FIGURES = {
  side: 0,
  seated: 1,
  stocky: 2,
  slender: 3,
  shortLegs: 4,
} as const;
export const AVATAR_MUZZLES = {
  standard: 0,
  snub: 1,
  long: 2,
  broad: 3,
  bearded: 4,
} as const;
export const AVATAR_COAT_TYPES = {
  smooth: 0,
  fluffy: 1,
  curly: 2,
  wire: 3,
} as const;

// Indices 0 and 1 retain their original species-specific meanings.
// For cats, indices 2, 3 and 4 map to feline ear shapes (curled-back,
// wide/Oriental and fluffy feathered) while preserving stored numbers.
const sharedEars = {
  button: 2,
  hound: 4,
  rounded: 5,
  tufted: 6,
  earTipped: 7,
} as const;
export const AVATAR_EARS = {
  dog: { floppy: 0, pointy: 1, folded: 3, ...sharedEars },
  cat: { pointy: 0, folded: 1, floppy: 3, ...sharedEars },
} as const;
const sharedTails = { straight: 0, plume: 2, kinked: 4, whip: 5 } as const;
export const AVATAR_TAILS = {
  dog: { ...sharedTails, curled: 1, bobtail: 3 },
  cat: { ...sharedTails, bobtail: 1, curled: 3 },
} as const;

export const AVATAR_MARKINGS = [
  "eyebrows",
  "muzzleMask",
  "blaze",
  "socks",
] as const;
// Indices 0–3 are fixed across both species; 4–6 append cat-exclusive charms.
export const AVATAR_CHARMS = [
  "tag",
  "heart",
  "star",
  "none",
  "bell",
  "fish",
  "bow",
] as const;
export type AvatarCharm = (typeof AVATAR_CHARMS)[number];
const customSkinSchema = z.object({
  bandana: z.boolean().default(false),
  charm: z.enum(AVATAR_CHARMS).default("tag"),
  recoveryCone: z.boolean().default(false),
});
export const DEFAULT_AVATAR_SKIN = customSkinSchema.parse({});

/**
 * How a pet's avatar looks, as picked from its photo and adjusted by the
 * owner. Species lives on the pet itself; the avatar gets both.
 */
const basicTraits = {
  coatPrimary: hexColorSchema,
  coatSecondary: hexColorSchema,
  pattern: variantSchema,
  ears: variantSchema,
  tail: variantSchema,
  build: variantSchema,
};
const addedTraits = {
  figure: variantSchema,
  muzzle: variantSchema,
  coatType: variantSchema,
  coatTertiary: hexColorSchema.nullable(),
  eyeColorLeft: hexColorSchema.nullable(),
  eyeColorRight: hexColorSchema.nullable(),
  markings: z.array(z.enum(AVATAR_MARKINGS)).max(AVATAR_MARKINGS.length),
  customSkin: customSkinSchema,
};

// Reads preserve the stored trait shape. Editors and new writes resolve
// defaults so older pets can be customized without a data migration.
const storedAvatarTraitsSchema = z
  .object(basicTraits)
  .extend(z.object(addedTraits).partial().shape);

export const avatarTraitsSchema = z.object({
  ...basicTraits,
  figure: addedTraits.figure.default(AVATAR_FIGURES.side),
  muzzle: addedTraits.muzzle.default(AVATAR_MUZZLES.standard),
  coatType: addedTraits.coatType.default(AVATAR_COAT_TYPES.smooth),
  coatTertiary: addedTraits.coatTertiary.default(null),
  eyeColorLeft: addedTraits.eyeColorLeft.default(null),
  eyeColorRight: addedTraits.eyeColorRight.default(null),
  markings: addedTraits.markings.default([]),
  customSkin: customSkinSchema.default(() => ({ ...DEFAULT_AVATAR_SKIN })),
});
/** Stored traits and renderer inputs can also come from older pets. */
export type AvatarTraits = z.input<typeof avatarTraitsSchema>;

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
  traits: storedAvatarTraitsSchema,
  createdAt: dateTimeSchema,
});
export type Pet = z.input<typeof petSchema>;

/**
 * What onboarding sends to save a new pet. The server adds the owner and
 * checks that the photo sits in the owner's folder.
 */
export const newPetSchema = petSchema
  .pick({
    name: true,
    species: true,
    breed: true,
    isMixedBreed: true,
    birthDate: true,
    sex: true,
    weightKg: true,
    photoPath: true,
  })
  .extend({ traits: avatarTraitsSchema });
export type NewPet = z.input<typeof newPetSchema>;

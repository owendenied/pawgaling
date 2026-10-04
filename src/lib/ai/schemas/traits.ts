import { z } from "zod";

import { speciesSchema } from "@/lib/types/common";
import { avatarTraitsSchema } from "@/lib/types/pet";

/**
 * What the photo → avatar traits call must return. The owner reviews and
 * can change every trait before it's saved.
 */
export const traitsOutputSchema = z
  .object({
    /** False when the photo shows no dog or cat; the rest is then null. */
    petFound: z.boolean(),
    species: speciesSchema.nullable(),
    traits: avatarTraitsSchema.nullable(),
    /** 0–1: how sure the model is. Low values ask the owner to check. */
    confidence: z.number().min(0).max(1),
  })
  .refine(
    (output) =>
      output.petFound === (output.species !== null && output.traits !== null),
    { message: "Species and traits are set exactly when a pet was found" },
  );
export type TraitsOutput = z.infer<typeof traitsOutputSchema>;

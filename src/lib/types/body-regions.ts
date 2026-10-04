import { z } from "zod";

/**
 * The tap regions on the avatar, in a fixed order. The avatar's `bandage`
 * input uses each region's position in this list plus one (0 = none), so
 * new regions may only ever be added at the end.
 */
export const BODY_REGIONS = [
  "head",
  "eyes",
  "ears",
  "mouth",
  "chest",
  "belly",
  "back",
  "front_left_leg",
  "front_right_leg",
  "back_left_leg",
  "back_right_leg",
  "tail",
] as const;

export const bodyRegionSchema = z.enum(BODY_REGIONS);
export type BodyRegion = z.infer<typeof bodyRegionSchema>;

export const BODY_REGION_LABELS: Record<BodyRegion, string> = {
  head: "Head",
  eyes: "Eyes",
  ears: "Ears",
  mouth: "Mouth",
  chest: "Chest",
  belly: "Belly",
  back: "Back",
  front_left_leg: "Front left leg",
  front_right_leg: "Front right leg",
  back_left_leg: "Back left leg",
  back_right_leg: "Back right leg",
  tail: "Tail",
};

/**
 * Converts a body region to the number the avatar's `bandage` input uses.
 *
 * @param region - The region to bandage, or null for none.
 * @returns 1–12 in `BODY_REGIONS` order, or 0 when `region` is null.
 */
export function bodyRegionNumber(region: BodyRegion | null): number {
  return region === null ? 0 : BODY_REGIONS.indexOf(region) + 1;
}

/**
 * Converts the avatar's `bandage` number back to a body region.
 *
 * @param value - The bandage number; 0 or an unknown number means none.
 * @returns The matching region, or null.
 */
export function bodyRegionFromNumber(value: number): BodyRegion | null {
  return BODY_REGIONS[value - 1] ?? null;
}

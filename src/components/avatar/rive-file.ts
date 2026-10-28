import type { Species } from "@/lib/types/common";

/** The Rive file and the names inside it (docs/design-system.md#rive-file). */
export const PET_RIVE = {
  src: "/rive/pawgaling-pet.riv",
  artboards: { dog: "Dog", cat: "Cat" },
  stateMachine: "PetStateMachine",
} as const satisfies {
  src: string;
  artboards: Record<Species, string>;
  stateMachine: string;
};

/**
 * The species whose artboard is finished in the Rive file. Every other
 * species gets the SVG avatar, and the file isn't fetched for it.
 *
 * Rive logs a console error for a missing file or artboard, so the app
 * only asks for what this list says is there. Add "dog" when
 * public/rive/pawgaling-pet.riv lands, and "cat" when its artboard does.
 */
export const RIVE_SPECIES: readonly Species[] = [];

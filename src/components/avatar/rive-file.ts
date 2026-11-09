import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Species } from "@/lib/types/common";

/** The Rive file and the names inside it (docs/design-system.md#rive-file). */
export const PET_RIVE = {
  src: "/rive/pawgaling-pet.riv",
  artboards: { dog: "Dog", cat: "Cat" },
  stateMachine: "PetStateMachine",
  homeArtboards: {
    dog: { desktop: "DogHome", phone: "DogHomePhone" },
    cat: { desktop: "CatHome", phone: "CatHomePhone" },
  },
  homeStateMachine: "HomeStateMachine",
  // The runtime itself, copied here by scripts/copy-rive-wasm.mjs.
  wasm: "/rive/rive.wasm",
  wasmFallback: "/rive/rive_fallback.wasm",
} as const satisfies {
  src: string;
  artboards: Record<Species, string>;
  stateMachine: string;
  homeArtboards: Record<Species, Record<"desktop" | "phone", string>>;
  homeStateMachine: string;
  wasm: string;
  wasmFallback: string;
};

/**
 * The fixed dog and cat art is available in the local sample-data preview.
 * Other sessions use SVG so each owner's avatar reflects their saved traits.
 */
export const RIVE_SPECIES: readonly Species[] =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_RIVE_PREVIEW === "1" &&
  !isSupabaseConfigured()
    ? ["dog", "cat"]
    : [];

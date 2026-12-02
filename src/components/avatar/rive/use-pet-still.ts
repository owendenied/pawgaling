import { useEffect, useState, useSyncExternalStore } from "react";

import type { RivePetConfig, RivePetValues } from "./pet-view-model";
import {
  NO_STILL,
  peekStill,
  requestStill,
  stillKey,
  subscribeStills,
  type PetStill,
} from "./still-store";

/**
 * How a component uses a pet's still:
 * - `off`: it doesn't (the drawn pet, or not known yet);
 * - `peek`: it shows one if this device has one, in memory or saved, but
 *   never draws one (a live pet keeps one of its own frames instead);
 * - `request`: it shows it, drawing it first if it's missing.
 */
export type StillUse = "off" | "peek" | "request";

/** A still as a component shows it. */
export interface ShownStill extends PetStill {
  /**
   * True when there was no still as the component mounted, so it should
   * fade in when it comes. A still already there (a page change) shows
   * at once.
   */
  fadeIn: boolean;
}

/**
 * A pet's still from `still-store.ts`, kept current as stills arrive and
 * scene versions change. Nothing on the server or while hydrating.
 *
 * When the pet's look changes (a new mood, a new coat), its last still
 * stays up until the new one is ready, so the picture swaps instead of
 * blinking out. Only within the same species: another species' still
 * would show the wrong pet.
 *
 * @param config - The species' scene.
 * @param values - The pet's view model values (`rivePetValues`).
 * @param use - See `StillUse`.
 * @returns The still, `NO_STILL` while there is none, or a failed still.
 */
export function usePetStill(
  config: RivePetConfig,
  values: RivePetValues,
  use: StillUse,
): ShownStill {
  const still = useSyncExternalStore(
    subscribeStills,
    // The key is worked out on each call: a new scene version changes it.
    () => (use === "off" ? NO_STILL : peekStill(config, values)),
    () => NO_STILL,
  );
  const wanted = use === "off" ? null : stillKey(config, values);
  const draw = use === "request";
  useEffect(() => {
    if (wanted) requestStill(config, values, draw);
    // `wanted` stands for config and values (new objects each render).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, draw]);

  const [fadeIn] = useState(still.scene === null);
  const [held, setHeld] = useState<{ src: string; still: PetStill } | null>(
    null,
  );
  // Remembering the last still during render, as React suggests for
  // state that follows a changing value.
  if (still.scene && held?.still !== still) {
    setHeld({ src: config.src, still });
  }
  const shown =
    use === "off" || still.scene || still.failed || held?.src !== config.src
      ? still
      : held.still;
  return { ...shown, fadeIn };
}

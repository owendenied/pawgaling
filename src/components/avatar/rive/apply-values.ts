import type { ViewModelInstance } from "@rive-app/react-webgl2";

import { parseHex } from "../parts/coat";
import type { RivePetValues } from "./pet-view-model";

/**
 * Writes a pet's values into a `Pet` view model instance. Properties an
 * older `.riv` scene doesn't declare (such as `eyeRight` before
 * heterochromia) are skipped.
 *
 * @param instance - The scene's view model instance, bound or not.
 * @param values - Colours, numbers and booleans from `rivePetValues`.
 */
export function applyRiveValues(
  instance: ViewModelInstance,
  values: RivePetValues,
): void {
  for (const [name, hex] of Object.entries(values.colors)) {
    const rgb = parseHex(hex);
    if (rgb) instance.color(name)?.argb(255, rgb.r, rgb.g, rgb.b);
  }
  for (const [name, value] of Object.entries(values.numbers)) {
    const property = instance.number(name);
    if (property) property.value = value;
  }
  for (const [name, value] of Object.entries(values.booleans)) {
    const property = instance.boolean(name);
    if (property) property.value = value;
  }
}

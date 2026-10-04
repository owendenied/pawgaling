import type { Species } from "@/lib/types/common";

/*
 * Plain names for each trait variant, for the trait editor. A variant's
 * number is its position in the list. The names describe the current art,
 * so they live with the avatar and change with it.
 */
function options(...labels: string[]) {
  return labels.map((label, value) => ({ value, label }));
}

export const PATTERN_OPTIONS = options("Solid", "Patches", "Tabby");
export const BUILD_OPTIONS = options("Small", "Medium", "Large");

export const EAR_OPTIONS: Record<Species, ReturnType<typeof options>> = {
  dog: options("Floppy", "Pointy"),
  cat: options("Pointy", "Folded"),
};

export const TAIL_OPTIONS: Record<Species, ReturnType<typeof options>> = {
  dog: options("Straight", "Curled"),
  cat: options("Long", "Short"),
};

import type { Species } from "@/lib/types/common";

/*
 * Plain names for each trait variant, for the trait editor. A variant's
 * number is its position in the list. The names describe the current art,
 * so they live with the avatar and change with it.
 */
function options(...labels: string[]) {
  return labels.map((label, value) => ({ value, label }));
}

export const PATTERN_OPTIONS = options(
  "Solid",
  "Piebald patches",
  "Tabby / tiger",
  "Brindle",
  "Merle / dapple",
  "Tuxedo",
  "Pointed",
  "Calico / tortoiseshell",
  "Saddle",
  "Spotted",
  "Husky mask",
  "Custom skin",
);
export const BUILD_OPTIONS = options("Small", "Medium", "Large");
export const FIGURE_OPTIONS = options(
  "Side view",
  "Seated",
  "Stocky",
  "Slender",
  "Short legs",
);
export const MUZZLE_OPTIONS = options(
  "Standard",
  "Snub",
  "Long",
  "Broad",
  "Bearded",
);
export const COAT_TYPE_OPTIONS = options(
  "Smooth / short",
  "Double / fluffy",
  "Curly / wavy",
  "Wire / scruffy",
);

const ears = ["Long hound", "Rounded", "Cropped / tufted", "Ear-tipped"];
export const EAR_OPTIONS: Record<Species, ReturnType<typeof options>> = {
  dog: options(
    "Floppy",
    "Pointy",
    "Half-flop / button",
    "Rose / folded",
    ...ears,
  ),
  cat: options(
    "Pointy",
    "Rose / folded",
    "Half-flop / button",
    "Floppy",
    ...ears,
  ),
};

export const TAIL_OPTIONS: Record<Species, ReturnType<typeof options>> = {
  dog: options(
    "Straight",
    "Curled",
    "Plume",
    "Bobtail",
    "Kinked / hooked",
    "Whip",
  ),
  cat: options(
    "Straight",
    "Bobtail",
    "Plume",
    "Curled",
    "Kinked / hooked",
    "Whip",
  ),
};

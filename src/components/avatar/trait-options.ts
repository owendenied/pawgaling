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

/**
 * Natural colours for the colour picker, each with a plain name for
 * screen readers. Coats run dark to light; owners fine-tune any of them
 * with the picker's sliders.
 */
export const COAT_SWATCHES = [
  { hex: "#1F1D24", name: "Black" },
  { hex: "#3A3740", name: "Charcoal" },
  { hex: "#6E7480", name: "Blue grey" },
  { hex: "#A9ABB0", name: "Silver" },
  { hex: "#5A3B2A", name: "Chocolate" },
  { hex: "#8B4A2B", name: "Liver" },
  { hex: "#984C28", name: "Red brown" },
  { hex: "#B85E24", name: "Rust" },
  { hex: "#C68642", name: "Tan" },
  { hex: "#E8964F", name: "Ginger" },
  { hex: "#D39C49", name: "Gold" },
  { hex: "#D8B488", name: "Fawn" },
  { hex: "#F3E3C7", name: "Cream" },
  { hex: "#F7F4EE", name: "White" },
] as const;

export const EYE_SWATCHES = [
  { hex: "#4E3524", name: "Dark brown" },
  { hex: "#8C6239", name: "Brown" },
  { hex: "#B5652C", name: "Copper" },
  { hex: "#C98A2C", name: "Amber" },
  { hex: "#D2A945", name: "Gold" },
  { hex: "#8D7B3A", name: "Hazel" },
  { hex: "#6E9A45", name: "Green" },
  { hex: "#6FA8D6", name: "Blue" },
] as const;

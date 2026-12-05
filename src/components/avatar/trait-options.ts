import type { Species } from "@/lib/types/common";
import type { AVATAR_MARKINGS, AvatarCharm } from "@/lib/types/pet";

/*
 * Plain names for each trait variant, for the trait editor. A variant's
 * number is its position in the list. The names describe the current art,
 * so they live with the avatar and change with it.
 */
function options(...labels: string[]) {
  return labels.map((label, value) => ({ value, label }));
}

export const PATTERN_OPTIONS: Record<Species, ReturnType<typeof options>> = {
  dog: options(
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
    "Tri-color patches",
  ),
  cat: options(
    "Solid",
    "Bi-color / cow",
    "Mackerel tabby",
    "Tortoiseshell",
    "Classic / swirl tabby",
    "Tuxedo",
    "Colorpoint",
    "Calico",
    "Turkish Van",
    "Spotted / Bengal",
    "Ticked / smoke",
    "Tri-color patches",
  ),
};
export const BUILD_OPTIONS = options("Small", "Medium", "Large");
export const FIGURE_OPTIONS = options(
  "Standard",
  "Seated",
  "Stocky",
  "Slender",
  "Short legs",
);
export const MUZZLE_OPTIONS: Record<Species, ReturnType<typeof options>> = {
  dog: options("Standard", "Snub", "Long", "Broad", "Bearded"),
  cat: options(
    "Classic feline",
    "Flat / Persian",
    "Wedge / Siamese",
    "Puffy cheeks",
    "Cheek ruff / mane",
  ),
};
export const COAT_TYPE_OPTIONS: Record<Species, ReturnType<typeof options>> = {
  dog: options(
    "Smooth / short",
    "Double / fluffy",
    "Curly / wavy",
    "Wire / scruffy",
  ),
  cat: options(
    "Sleek shorthair",
    "Fluffy longhair",
    "Rex / wavy",
    "Plush / dense",
  ),
};

const dogSharedEars = [
  "Long hound",
  "Rounded",
  "Cropped / tufted",
  "Ear-tipped",
];
export const EAR_OPTIONS: Record<Species, ReturnType<typeof options>> = {
  dog: options(
    "Floppy",
    "Pointy",
    "Half-flop / button",
    "Rose / folded",
    ...dogSharedEars,
  ),
  cat: options(
    "Classic pointed",
    "Folded",
    "Curled-back",
    "Wide / Oriental",
    "Fluffy feathered",
    "Small rounded",
    "Lynx-tufted",
    "Ear-tipped",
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
    "Question-mark upright",
    "Pom / bobtail",
    "Plumed / bottlebrush",
    "Curled-tip",
    "Kinked / hooked",
    "Sleek / whip",
  ),
};

export const MARKING_LABELS: Record<
  Species,
  Record<(typeof AVATAR_MARKINGS)[number], string>
> = {
  dog: {
    eyebrows: "Eyebrow pips",
    muzzleMask: "Muzzle mask",
    blaze: "Blaze",
    socks: "Socks / boots",
  },
  cat: {
    eyebrows: "Forehead M / brow pips",
    muzzleMask: "Whisker pads / chin bib",
    blaze: "Nose blaze / locket",
    socks: "Mittens / white paws",
  },
};

export const CHARM_OPTIONS: Record<
  Species,
  readonly { value: AvatarCharm; label: string }[]
> = {
  dog: [
    { value: "tag", label: "Tag" },
    { value: "heart", label: "Heart" },
    { value: "star", label: "Star" },
    { value: "none", label: "None" },
  ],
  cat: [
    { value: "bell", label: "Bell" },
    { value: "fish", label: "Fish tag" },
    { value: "bow", label: "Bow tie" },
    { value: "tag", label: "Tag" },
    { value: "heart", label: "Heart" },
    { value: "star", label: "Star" },
    { value: "none", label: "None" },
  ],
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
  { hex: "#3FA34D", name: "Emerald" },
  { hex: "#6FA8D6", name: "Blue" },
  { hex: "#8FD3F4", name: "Ice blue" },
] as const;

export const BANDANA_SWATCHES = [
  { hex: "#7A4FF0", name: "Ube" },
  { hex: "#FFC21A", name: "Mango" },
  { hex: "#58C322", name: "Calamansi" },
  { hex: "#FF8A3D", name: "Papaya" },
  { hex: "#21759B", name: "Sky" },
  { hex: "#F26D85", name: "Coral" },
  { hex: "#C4814D", name: "Warm tan" },
  { hex: "#F3E3C7", name: "Cream" },
  { hex: "#3A3740", name: "Charcoal" },
] as const;

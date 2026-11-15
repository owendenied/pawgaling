import type { Species } from "@/lib/types/common";
import {
  AVATAR_BUILDS as build,
  AVATAR_COAT_TYPES as coat,
  AVATAR_EARS as ears,
  AVATAR_FIGURES as figure,
  AVATAR_MUZZLES as muzzle,
  AVATAR_PATTERNS as pattern,
  AVATAR_TAILS as tail,
  avatarTraitsSchema,
  type AvatarTraits,
} from "@/lib/types/pet";

const BASE_TRAITS: Record<Species, AvatarTraits> = {
  dog: {
    coatPrimary: "#C68642",
    coatSecondary: "#F3E3C7",
    pattern: pattern.solid,
    ears: ears.dog.floppy,
    tail: tail.dog.straight,
    build: build.medium,
    figure: figure.seated,
    customSkin: { charm: "none" },
  },
  cat: {
    coatPrimary: "#8A8D91",
    coatSecondary: "#4A4C50",
    pattern: pattern.solid,
    ears: ears.cat.pointy,
    tail: tail.cat.straight,
    build: build.small,
    figure: figure.seated,
    customSkin: { charm: "none" },
  },
};

// A starting look for each breed. Every field can be edited independently.
const PRESETS = {
  dog: {
    Aspin: {
      coatPrimary: "#C18B54",
      coatSecondary: "#F2D9B5",
      ears: ears.dog.button,
      tail: tail.dog.curled,
      markings: ["blaze"],
    },
    Beagle: {
      coatPrimary: "#BA773C",
      coatSecondary: "#3F3230",
      pattern: pattern.saddle,
      ears: ears.dog.hound,
      markings: ["blaze", "socks"],
    },
    "Belgian Malinois": {
      coatPrimary: "#BB8252",
      coatSecondary: "#402E29",
      pattern: pattern.mask,
      ears: ears.dog.pointy,
      muzzle: muzzle.long,
      build: build.large,
      figure: figure.slender,
    },
    Chihuahua: {
      coatPrimary: "#D7A971",
      ears: ears.dog.pointy,
      tail: tail.dog.whip,
      muzzle: muzzle.snub,
      build: build.small,
      figure: figure.slender,
    },
    "Chow Chow": {
      coatPrimary: "#B67442",
      coatType: coat.fluffy,
      ears: ears.dog.rounded,
      tail: tail.dog.curled,
      muzzle: muzzle.broad,
      build: build.large,
      figure: figure.stocky,
    },
    Dachshund: {
      coatPrimary: "#984C28",
      ears: ears.dog.hound,
      muzzle: muzzle.long,
      build: build.small,
      figure: figure.shortLegs,
    },
    Dalmatian: {
      coatPrimary: "#F5F0E8",
      coatSecondary: "#323138",
      pattern: pattern.spotted,
      ears: ears.dog.floppy,
      tail: tail.dog.whip,
      figure: figure.slender,
      build: build.large,
    },
    "French Bulldog": {
      coatPrimary: "#C3A482",
      coatSecondary: "#524342",
      pattern: pattern.mask,
      ears: ears.dog.rounded,
      tail: tail.dog.bobtail,
      muzzle: muzzle.snub,
      build: build.small,
      figure: figure.stocky,
    },
    "German Shepherd": {
      coatPrimary: "#B68051",
      coatSecondary: "#44332C",
      pattern: pattern.saddle,
      ears: ears.dog.pointy,
      tail: tail.dog.plume,
      muzzle: muzzle.long,
      figure: figure.slender,
      build: build.large,
    },
    "Golden Retriever": {
      coatPrimary: "#D39C49",
      coatSecondary: "#F2CE86",
      coatType: coat.fluffy,
      tail: tail.dog.plume,
      build: build.large,
    },
    "Labrador Retriever": {
      coatPrimary: "#DBB976",
      muzzle: muzzle.broad,
      build: build.large,
      figure: figure.stocky,
    },
    "Japanese Spitz": {
      coatPrimary: "#EEE9E0",
      coatSecondary: "#FCF4E9",
      ears: ears.dog.pointy,
      tail: tail.dog.plume,
      coatType: coat.fluffy,
      build: build.small,
    },
    Maltese: {
      coatPrimary: "#F4EFE9",
      coatSecondary: "#FDF6EB",
      ears: ears.dog.hound,
      tail: tail.dog.plume,
      coatType: coat.fluffy,
      muzzle: muzzle.bearded,
      figure: figure.shortLegs,
      build: build.small,
    },
    Pomeranian: {
      coatPrimary: "#DE9A52",
      coatType: coat.fluffy,
      ears: ears.dog.pointy,
      tail: tail.dog.plume,
      build: build.small,
    },
    Poodle: {
      coatPrimary: "#A96940",
      coatType: coat.curly,
      ears: ears.dog.hound,
      muzzle: muzzle.long,
      tail: tail.dog.plume,
      figure: figure.slender,
    },
    Pug: {
      coatPrimary: "#D8B488",
      coatSecondary: "#463D39",
      pattern: pattern.mask,
      ears: ears.dog.button,
      tail: tail.dog.curled,
      muzzle: muzzle.snub,
      build: build.small,
      figure: figure.stocky,
    },
    "Shih Tzu": {
      coatPrimary: "#E9D5B9",
      coatSecondary: "#9C613D",
      pattern: pattern.patches,
      coatType: coat.fluffy,
      ears: ears.dog.hound,
      muzzle: muzzle.bearded,
      tail: tail.dog.plume,
      build: build.small,
      figure: figure.shortLegs,
    },
    "Siberian Husky": {
      coatPrimary: "#747986",
      coatSecondary: "#F0EEE8",
      pattern: pattern.mask,
      coatType: coat.fluffy,
      ears: ears.dog.pointy,
      tail: tail.dog.plume,
      eyeColorLeft: "#71B5D0",
      eyeColorRight: "#71B5D0",
      build: build.large,
    },
  },
  cat: {
    Puspin: {
      coatPrimary: "#ADA29A",
      coatSecondary: "#85766D",
      pattern: pattern.tabby,
      tail: tail.cat.kinked,
      eyeColorLeft: "#566645",
      eyeColorRight: "#566645",
    },
    "American Shorthair": {
      coatPrimary: "#B7B6BA",
      coatSecondary: "#625F67",
      pattern: pattern.tabby,
      figure: figure.stocky,
      build: build.medium,
    },
    Bengal: {
      coatPrimary: "#BE8753",
      coatSecondary: "#563B32",
      pattern: pattern.spotted,
      tail: tail.cat.whip,
      figure: figure.slender,
      build: build.medium,
    },
    "British Shorthair": {
      coatPrimary: "#7D8595",
      ears: ears.cat.rounded,
      muzzle: muzzle.broad,
      eyeColorLeft: "#B7732C",
      eyeColorRight: "#B7732C",
      build: build.medium,
      figure: figure.stocky,
    },
    "Exotic Shorthair": {
      coatPrimary: "#B4A39B",
      muzzle: muzzle.snub,
      ears: ears.cat.rounded,
      build: build.medium,
      figure: figure.stocky,
    },
    Himalayan: {
      coatPrimary: "#EFE1CF",
      coatSecondary: "#695452",
      pattern: pattern.pointed,
      muzzle: muzzle.snub,
      coatType: coat.fluffy,
      tail: tail.cat.plume,
      eyeColorLeft: "#74AFC5",
      eyeColorRight: "#74AFC5",
    },
    "Maine Coon": {
      coatPrimary: "#9E7860",
      coatSecondary: "#594537",
      pattern: pattern.tabby,
      ears: ears.cat.tufted,
      muzzle: muzzle.broad,
      coatType: coat.fluffy,
      tail: tail.cat.plume,
      build: build.large,
    },
    Persian: {
      coatPrimary: "#EDE5DC",
      ears: ears.cat.rounded,
      muzzle: muzzle.snub,
      coatType: coat.fluffy,
      tail: tail.cat.plume,
      build: build.medium,
      figure: figure.stocky,
    },
    Ragdoll: {
      coatPrimary: "#E8DDD1",
      coatSecondary: "#7C6960",
      pattern: pattern.pointed,
      coatType: coat.fluffy,
      tail: tail.cat.plume,
      markings: ["socks"],
      eyeColorLeft: "#7BA6C6",
      eyeColorRight: "#7BA6C6",
      build: build.large,
    },
    "Scottish Fold": {
      coatPrimary: "#B5AA9E",
      coatSecondary: "#7A6C62",
      pattern: pattern.tabby,
      ears: ears.cat.folded,
      muzzle: muzzle.broad,
      figure: figure.stocky,
    },
    Siamese: {
      coatPrimary: "#E9D5B6",
      coatSecondary: "#59413D",
      pattern: pattern.pointed,
      tail: tail.cat.whip,
      eyeColorLeft: "#67A9CC",
      eyeColorRight: "#67A9CC",
      figure: figure.slender,
    },
  },
} satisfies Record<Species, Record<string, Partial<AvatarTraits>>>;

export function avatarPresetNames(species: Species): string[] {
  return Object.keys(PRESETS[species]).sort();
}

const BREED_ALIASES: Readonly<Record<string, string>> = {
  labrador: "labradorretriever",
  frenchie: "frenchbulldog",
  husky: "siberianhusky",
  pom: "pomeranian",
  asongpinoy: "aspin",
  pusangpinoy: "puspin",
};

function breedKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function getAvatarPreset(species: Species, breed: string) {
  const key = breedKey(breed);
  const preset = Object.entries(PRESETS[species]).find(
    ([name]) => breedKey(name) === (BREED_ALIASES[key] ?? key),
  );
  return preset
    ? avatarTraitsSchema.parse({ ...BASE_TRAITS[species], ...preset[1] })
    : null;
}

export function defaultAvatarTraits(species: Species, breed?: string) {
  return (
    (breed ? getAvatarPreset(species, breed) : null) ??
    avatarTraitsSchema.parse(BASE_TRAITS[species])
  );
}

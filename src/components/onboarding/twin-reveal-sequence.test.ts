import { describe, expect, it } from "vitest";

import { rivePetValues } from "@/components/avatar/rive/pet-view-model";
import { AVATAR_MOODS } from "@/components/avatar/types";
import { BRAND_COLORS } from "@/lib/design/brand-colors";
import {
  AVATAR_BUILDS,
  AVATAR_COAT_TYPES,
  AVATAR_EARS,
  AVATAR_FIGURES,
  AVATAR_PATTERNS,
  AVATAR_TAILS,
  type AvatarTraits,
} from "@/lib/types/pet";

import {
  describeFoundTraits,
  moodForRevealStage,
  nearestCoatColorName,
  TWIN_REVEAL_STAGES,
  traitsForRevealStage,
} from "./twin-reveal-sequence";

const SAMPLE_DOG: AvatarTraits = {
  coatPrimary: "#F3E3C7",
  coatSecondary: "#C68642",
  pattern: AVATAR_PATTERNS.patches,
  ears: AVATAR_EARS.dog.pointy,
  tail: AVATAR_TAILS.dog.curled,
  build: AVATAR_BUILDS.large,
  figure: AVATAR_FIGURES.slender,
  coatType: AVATAR_COAT_TYPES.fluffy,
  markings: ["blaze"],
  customSkin: { bandana: true, charm: "star", recoveryCone: false },
};

describe("traitsForRevealStage & moodForRevealStage", () => {
  it("builds the twin progressively through body, coat, ears, tail, and wag", () => {
    const snapshots = TWIN_REVEAL_STAGES.map((stage) =>
      traitsForRevealStage(SAMPLE_DOG, stage),
    );
    const [body, coat, ears, tail, wag] = snapshots;

    // 1. Body: figure & build set, coat neutral, ears/tail at base index 0.
    expect(body.figure).toBe(AVATAR_FIGURES.slender);
    expect(body.build).toBe(AVATAR_BUILDS.large);
    expect(body.coatPrimary).toBe(BRAND_COLORS.wall);
    expect(body.pattern).toBe(AVATAR_PATTERNS.solid);
    expect(body.ears).toBe(0);
    expect(body.tail).toBe(0);
    expect(body.markings).toEqual([]);

    // 2. Coat: real coat colours, pattern, texture & markings paint in.
    expect(coat.coatPrimary).toBe("#F3E3C7");
    expect(coat.coatSecondary).toBe("#C68642");
    expect(coat.pattern).toBe(AVATAR_PATTERNS.patches);
    expect(coat.coatType).toBe(AVATAR_COAT_TYPES.fluffy);
    expect(coat.markings).toEqual(["blaze"]);
    expect(coat.ears).toBe(0);
    expect(coat.tail).toBe(0);

    // 3. Ears: real ear shape snaps on while tail still waits.
    expect(ears.ears).toBe(AVATAR_EARS.dog.pointy);
    expect(ears.tail).toBe(0);

    // 4. Tail: real tail and accessories attach.
    expect(tail.tail).toBe(AVATAR_TAILS.dog.curled);
    expect(tail.customSkin?.bandana).toBe(true);

    // 5. Wag: complete traits match target.
    expect(wag).toEqual(tail);
  });

  it("sequences Rive view-model properties cleanly at each stage", () => {
    const vmByStage = TWIN_REVEAL_STAGES.map((stage) =>
      rivePetValues(
        { species: "dog", ...traitsForRevealStage(SAMPLE_DOG, stage) },
        {
          health: 100,
          energy: 90,
          mood: moodForRevealStage(stage),
          bandage: 0,
          examined: false,
        },
      ),
    );
    const [bodyVm, coatVm, earsVm, tailVm, wagVm] = vmByStage;

    expect(bodyVm.colors.coat).toBe(BRAND_COLORS.wall);
    expect(coatVm.colors.coat).toBe("#f3e3c7");
    expect(coatVm.numbers.pattern).toBe(AVATAR_PATTERNS.patches);
    expect(coatVm.numbers.ears).toBe(0);
    expect(earsVm.numbers.ears).toBe(AVATAR_EARS.dog.pointy);
    expect(earsVm.numbers.tail).toBe(0);
    expect(tailVm.numbers.tail).toBe(AVATAR_TAILS.dog.curled);
    expect(tailVm.numbers.mood).toBe(AVATAR_MOODS.neutral);
    expect(wagVm.numbers.mood).toBe(AVATAR_MOODS.happy);
  });
});

describe("nearestCoatColorName & describeFoundTraits", () => {
  it("maps coat hex values to the nearest named coat swatch", () => {
    expect(nearestCoatColorName("#F3E3C7")).toBe("Cream");
    expect(nearestCoatColorName("#C68642")).toBe("Tan");
    expect(nearestCoatColorName("#1E1C22")).toBe("Black");
    expect(nearestCoatColorName("invalid")).toBe("Warm");
  });

  it("produces clickable pills mapped to Coat and Shape tabs for dogs", () => {
    const pills = describeFoundTraits("dog", SAMPLE_DOG);
    expect(pills.map((p) => [p.label, p.group, p.part])).toEqual([
      ["Cream coat", "coat", "coatColor"],
      ["Piebald patches", "coat", "pattern"],
      ["Pointy ears", "shape", "ears"],
      ["Curled tail", "shape", "tail"],
      ["Large build", "shape", "build"],
    ]);
    expect(pills[0]?.swatch).toBe("#F3E3C7");
  });

  it("omits a pattern pill for solid coats and avoids redundant ear/tail wording", () => {
    const pills = describeFoundTraits("cat", {
      coatPrimary: "#1F1D24",
      coatSecondary: "#3A3740",
      pattern: AVATAR_PATTERNS.solid,
      ears: AVATAR_EARS.cat.earTipped,
      tail: AVATAR_TAILS.cat.bobtail,
      build: AVATAR_BUILDS.small,
    });
    expect(pills.map((p) => p.label)).toEqual([
      "Black coat",
      "Ear-tipped",
      "Pom / bobtail",
      "Small build",
    ]);
  });
});

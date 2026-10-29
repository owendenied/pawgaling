import { describe, expect, it } from "vitest";

import { createMockData, MOCK_IDS } from "@/lib/mock";
import { BODY_REGIONS, bodyRegionNumber } from "@/lib/types/body-regions";
import { AVATAR_BUILDS, AVATAR_PATTERNS } from "@/lib/types/pet";

import {
  AVATAR_MOODS,
  PET_AREAS,
  PET_BUILDS,
  PET_MOODS,
  PET_PATTERNS,
  type PetAvatarState,
  type PetAvatarTraits,
} from "./types";
import {
  avatarLabel,
  derivePetState,
  regionFromTappedArea,
  toPetViewModel,
} from "./use-pet-state";

const data = createMockData(new Date("2026-10-04T02:00:00Z"));
const bantay = data.pets.find((pet) => pet.id === MOCK_IDS.pets.bantay)!;
const mingming = data.pets.find((pet) => pet.id === MOCK_IDS.pets.mingming)!;
const plan = data.plans[0];
const [doneCheckIn, upcomingCheckIn] = data.checkIns;

describe("derivePetState", () => {
  it("passes the pet's traits straight through", () => {
    const state = derivePetState({ pet: mingming });
    expect(state).toMatchObject({ species: "cat", ...mingming.traits });
  });

  it("shows a pet with nothing going on as happy and healthy", () => {
    expect(derivePetState({ pet: mingming })).toMatchObject({
      health: 100,
      mood: AVATAR_MOODS.happy,
      bandage: 0,
      examined: false,
    });
  });

  it("bandages the affected region during a recovery", () => {
    const state = derivePetState({ pet: bantay, activePlan: plan });
    expect(state.bandage).toBe(bodyRegionNumber("back_left_leg"));
  });

  it("shows an improving check-in as recovering", () => {
    const withoutCheckIn = derivePetState({ pet: bantay, activePlan: plan });
    const improving = derivePetState({
      pet: bantay,
      activePlan: plan,
      latestCheckIn: doneCheckIn,
    });
    expect(improving.health).toBeGreaterThan(withoutCheckIn.health);
    expect(improving.mood).toBe(AVATAR_MOODS.neutral);
  });

  it("never makes the avatar sadder for a missed check-in", () => {
    const onTime = derivePetState({ pet: bantay, activePlan: plan });
    const missed = derivePetState({
      pet: bantay,
      activePlan: plan,
      latestCheckIn: upcomingCheckIn,
    });
    expect(missed.mood).toBe(onTime.mood);
    expect(missed.health).toBe(onTime.health);
  });

  it("follows a recent check's urgency when there's no plan", () => {
    const emergency = data.checks.find(
      (check) => check.id === MOCK_IDS.checks.bantayChocolate,
    );
    const state = derivePetState({ pet: bantay, recentCheck: emergency });
    expect(state.mood).toBe(AVATAR_MOODS.unwell);
    expect(state.bandage).toBe(0);
  });

  it("is examined while a check is being analyzed", () => {
    expect(derivePetState({ pet: mingming, examining: true }).examined).toBe(
      true,
    );
  });
});

describe("avatarLabel", () => {
  it("describes the mood, bandage and examination in words", () => {
    expect(
      avatarLabel("Bantay", {
        mood: AVATAR_MOODS.neutral,
        bandage: bodyRegionNumber("back_left_leg"),
        examined: true,
      }),
    ).toBe(
      "Bantay, doing okay, with a bandage on the back left leg, being examined",
    );
  });

  it("keeps it short when nothing is going on", () => {
    expect(
      avatarLabel("Mingming", {
        mood: AVATAR_MOODS.happy,
        bandage: 0,
        examined: false,
      }),
    ).toBe("Mingming, looking happy");
  });
});

describe("toPetViewModel", () => {
  const props: PetAvatarTraits & PetAvatarState = {
    species: "dog",
    coatPrimary: "#C68642",
    coatSecondary: "#f3e3c7",
    pattern: AVATAR_PATTERNS.patches,
    ears: 1,
    tail: 1,
    build: AVATAR_BUILDS.medium,
    health: 60,
    energy: 50,
    mood: AVATAR_MOODS.worried,
    bandage: bodyRegionNumber("back_left_leg"),
    examined: true,
  };

  it("maps every prop to the view model's names and values", () => {
    expect(toPetViewModel(props)).toEqual({
      coatPrimary: { r: 0xc6, g: 0x86, b: 0x42 },
      coatSecondary: { r: 0xf3, g: 0xe3, b: 0xc7 },
      pattern: "patches",
      build: "medium",
      ears: 1,
      tail: 1,
      health: 60,
      energy: 50,
      mood: "worried",
      bandageArea: "backLeftLeg",
      examined: true,
    });
  });

  it("falls back to the first option for unknown variants", () => {
    const state = toPetViewModel({
      ...props,
      species: "cat",
      pattern: 9,
      build: -1,
      ears: 7,
      tail: 1.5,
      mood: 12,
      bandage: 99,
    });
    expect(state).toMatchObject({
      pattern: "solid",
      build: "small",
      ears: 0,
      tail: 0,
      mood: "happy",
      bandageArea: "none",
    });
  });

  it("keeps health and energy within 0–100", () => {
    expect(toPetViewModel({ ...props, health: 140, energy: -5 })).toMatchObject(
      { health: 100, energy: 0 },
    );
    expect(
      toPetViewModel({ ...props, health: Number.NaN, energy: Infinity }),
    ).toMatchObject({ health: 100, energy: 90 });
  });

  it("draws a plain coat when a color can't be read", () => {
    const state = toPetViewModel({ ...props, coatPrimary: "brown" });
    expect(state.coatPrimary).toEqual({ r: 0xc6, g: 0x86, b: 0x42 });
  });

  it("lists enum values in the same order as the prop numbers", () => {
    for (const [name, value] of Object.entries(AVATAR_PATTERNS)) {
      expect(PET_PATTERNS[value]).toBe(name);
    }
    for (const [name, value] of Object.entries(AVATAR_BUILDS)) {
      expect(PET_BUILDS[value]).toBe(name);
    }
    for (const [name, value] of Object.entries(AVATAR_MOODS)) {
      expect(PET_MOODS[value]).toBe(name);
    }
    for (const region of BODY_REGIONS) {
      const camelCase = region.replace(/_(\w)/g, (_, c: string) =>
        c.toUpperCase(),
      );
      expect(PET_AREAS[bodyRegionNumber(region)]).toBe(camelCase);
    }
  });
});

describe("regionFromTappedArea", () => {
  it("turns every tapped area back into its body region", () => {
    for (const region of BODY_REGIONS) {
      const area = PET_AREAS[bodyRegionNumber(region)];
      expect(regionFromTappedArea(area)).toBe(region);
    }
  });

  it("reports nothing for none, unknown or missing areas", () => {
    expect(regionFromTappedArea("none")).toBeNull();
    expect(regionFromTappedArea("wing")).toBeNull();
    expect(regionFromTappedArea(null)).toBeNull();
  });
});

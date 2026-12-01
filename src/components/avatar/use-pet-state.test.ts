import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { createMockData, MOCK_IDS } from "@/lib/mock";
import { bodyRegionNumber } from "@/lib/types/body-regions";

import { AVATAR_MOODS } from "./types";
import { avatarLabel, derivePetState, usePetState } from "./use-pet-state";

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

  it("shows today's daily check gently, never as unwell", () => {
    const normal = derivePetState({
      pet: mingming,
      today: { energy: "normal", eating: "normal" },
    });
    expect(normal.mood).toBe(AVATAR_MOODS.happy);

    const lower = derivePetState({
      pet: mingming,
      today: { energy: "lower", eating: "normal" },
    });
    expect(lower.mood).toBe(AVATAR_MOODS.neutral);
    expect(lower.energy).toBeLessThan(normal.energy);

    const lowest = derivePetState({
      pet: mingming,
      today: { energy: "normal", eating: "not_eating" },
    });
    expect(lowest.mood).toBe(AVATAR_MOODS.worried);
    expect(lowest.mood).not.toBe(AVATAR_MOODS.unwell);
  });

  it("lets a plan or a recent check outweigh the daily check", () => {
    const state = derivePetState({
      pet: bantay,
      activePlan: plan,
      today: { energy: "very_low", eating: "not_eating" },
    });
    expect(state.bandage).toBe(bodyRegionNumber("back_left_leg"));
    expect(state.mood).toBe(AVATAR_MOODS.neutral);
  });
});

describe("usePetState", () => {
  it("passes the plan's healing through, so the bandage shrinks", () => {
    const { result, rerender } = renderHook(
      ({ healing }: { healing: number }) =>
        usePetState({ pet: bantay, activePlan: plan, healing }),
      { initialProps: { healing: 0.25 } },
    );
    expect(result.current.healing).toBe(0.25);

    rerender({ healing: 0.75 });
    expect(result.current.healing).toBe(0.75);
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

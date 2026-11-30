import { describe, expect, it } from "vitest";

import { AVATAR_FIGURES } from "@/lib/types/pet";

import { mockTraits, standingFigure } from "./traits";

describe("standingFigure", () => {
  const found = mockTraits({ species: "cat" });

  it("turns a seated answer into the standing side view", () => {
    const seated = {
      ...found,
      traits: { ...found.traits!, figure: AVATAR_FIGURES.seated },
    };
    expect(standingFigure(seated).traits?.figure).toBe(AVATAR_FIGURES.side);
  });

  it.each([
    AVATAR_FIGURES.side,
    AVATAR_FIGURES.stocky,
    AVATAR_FIGURES.slender,
    AVATAR_FIGURES.shortLegs,
  ])("keeps body type %d as it is", (figure) => {
    const answer = { ...found, traits: { ...found.traits!, figure } };
    expect(standingFigure(answer)).toBe(answer);
  });

  it("leaves an answer without a pet alone", () => {
    const none = {
      petFound: false,
      species: null,
      traits: null,
      confidence: 0.9,
    };
    expect(standingFigure(none)).toBe(none);
  });
});

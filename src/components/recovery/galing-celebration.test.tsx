import { render, screen } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { describe, expect, it } from "vitest";

import { ScreenMood } from "@/components/design/screen-mood";
import { createMockPets } from "@/lib/mock/pets";

import { GalingCelebration } from "./galing-celebration";

const NOW = new Date("2026-11-04T16:30:00+08:00");
const [BANTAY] = createMockPets(NOW);

describe("GalingCelebration", () => {
  it("reuses shared RoomDecor with ambient light, food bowl, and keepsakes", () => {
    const { container } = render(
      <MotionConfig skipAnimations>
        <ScreenMood mood="petWorld">
          <GalingCelebration
            pet={BANTAY}
            sky="golden"
            nowIso={NOW.toISOString()}
            plate={<h1>Galing!</h1>}
          />
        </ScreenMood>
      </MotionConfig>,
    );

    expect(screen.getByRole("heading", { name: "Galing!" })).toBeDefined();
    expect(
      container.querySelector('[data-room-decor="galing"]'),
    ).not.toBeNull();
    expect(
      container.querySelector('[data-room-lighting="golden"]'),
    ).not.toBeNull();
    expect(container.querySelector('[data-bowl="full"]')).not.toBeNull();
    expect(container.querySelector('[data-keepsake="medal"]')).not.toBeNull();
  });

  it("hides the celebration room and avatar in emergency mode", () => {
    const { container } = render(
      <MotionConfig skipAnimations>
        <ScreenMood mood="emergency">
          <GalingCelebration
            pet={BANTAY}
            sky="morning"
            plate={<h1>Galing!</h1>}
          />
        </ScreenMood>
      </MotionConfig>,
    );

    expect(container.querySelector('[data-room-decor="galing"]')).toBeNull();
    expect(screen.queryByRole("heading", { name: "Galing!" })).toBeNull();
  });
});

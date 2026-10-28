import { fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { ScreenMood } from "@/components/design/screen-mood";
import { BODY_REGIONS, bodyRegionNumber } from "@/lib/types/body-regions";

import { PetAvatar } from "./pet-avatar";
import type { PetAvatarProps } from "./types";

const props: PetAvatarProps = {
  "aria-label": "Bantay, looking happy",
  species: "dog",
  coatPrimary: "#C68642",
  coatSecondary: "#F3E3C7",
  pattern: 1,
  ears: 1,
  tail: 1,
  build: 1,
  health: 100,
  energy: 90,
  mood: 0,
  bandage: 0,
  examined: false,
};

// Animations aren't under test, so skip them.
function renderStill(ui: ReactNode) {
  return render(<MotionConfig skipAnimations>{ui}</MotionConfig>);
}

describe("PetAvatar", () => {
  it("is an image with a readable label", () => {
    renderStill(<PetAvatar {...props} />);
    expect(
      screen.getByRole("img", { name: "Bantay, looking happy" }),
    ).toBeDefined();
  });

  it("draws a cat and unknown trait variants without breaking", () => {
    renderStill(
      <PetAvatar
        {...props}
        species="cat"
        pattern={9}
        ears={7}
        tail={5}
        build={4}
        mood={12}
      />,
    );
    expect(screen.getByRole("img")).toBeDefined();
  });

  it("puts the bandage on the requested region", () => {
    const { container } = renderStill(
      <PetAvatar {...props} bandage={bodyRegionNumber("back_left_leg")} />,
    );
    expect(
      container.querySelector("[data-bandage]")?.getAttribute("data-bandage"),
    ).toBe("back_left_leg");
  });

  it("shows the scanning ring only while examined", () => {
    const { container, rerender } = renderStill(<PetAvatar {...props} />);
    expect(container.querySelector("[data-examined]")).toBeNull();
    rerender(
      <MotionConfig skipAnimations>
        <PetAvatar {...props} examined />
      </MotionConfig>,
    );
    expect(container.querySelector("[data-examined]")).not.toBeNull();
  });

  it("gives every body region a real button under the picture", () => {
    const onRegionTap = vi.fn();
    renderStill(<PetAvatar {...props} onRegionTap={onRegionTap} />);
    const row = screen.getByRole("group", { name: "Body areas" });

    expect(within(row).getAllByRole("button")).toHaveLength(
      BODY_REGIONS.length,
    );
    fireEvent.click(
      within(row).getByRole("button", { name: "Front left leg" }),
    );
    expect(onRegionTap).toHaveBeenLastCalledWith("front_left_leg");
  });

  it("reports taps on the picture to the same handler", () => {
    const onRegionTap = vi.fn();
    const { container } = renderStill(
      <PetAvatar {...props} onRegionTap={onRegionTap} />,
    );
    fireEvent.click(container.querySelector('[data-region="tail"]')!);
    expect(onRegionTap).toHaveBeenLastCalledWith("tail");
  });

  it("has no body-area buttons without tap-to-point", () => {
    renderStill(<PetAvatar {...props} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("steps aside on emergency screens", () => {
    renderStill(
      <ScreenMood mood="emergency">
        <PetAvatar {...props} />
      </ScreenMood>,
    );
    expect(screen.queryByRole("img")).toBeNull();
  });
});

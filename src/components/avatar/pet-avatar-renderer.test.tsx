import { render, screen } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ScreenMood } from "@/components/design/screen-mood";
import { AVATAR_COAT_TYPES } from "@/lib/types/pet";

import { PetAvatar } from "./pet-avatar";
import type { PetAvatarProps } from "./types";

// Pretend the dog's artboard exists, and stand in for the Rive renderer:
// jsdom can't run Rive's WASM.
const rive = vi.hoisted(() => ({
  outcome: "ready" as "ready" | "error" | "loading",
  mounts: 0,
  still: null as boolean | null,
}));

vi.mock("./rive-file", () => ({ RIVE_SPECIES: ["dog"] }));

vi.mock("./rive-pet-avatar", async () => {
  const { useEffect } = await import("react");
  return {
    default: function FakeRive({
      still,
      onReady,
      onError,
    }: {
      still: boolean;
      onReady: () => void;
      onError: () => void;
    }) {
      useEffect(() => {
        rive.mounts += 1;
      }, []);
      useEffect(() => {
        rive.still = still;
      }, [still]);
      useEffect(() => {
        if (rive.outcome === "ready") onReady();
        if (rive.outcome === "error") onError();
      }, [onReady, onError]);
      return <canvas data-testid="rive" />;
    },
  };
});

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

function renderAvatar(overrides: Partial<PetAvatarProps> = {}) {
  return render(
    <MotionConfig skipAnimations>
      <PetAvatar {...props} {...overrides} />
    </MotionConfig>,
  );
}

describe("PetAvatar renderers", () => {
  beforeEach(() => {
    rive.outcome = "ready";
    rive.mounts = 0;
    rive.still = null;
  });

  it("lets Rive idle in the pet's world", async () => {
    renderAvatar();
    await vi.waitFor(() => expect(rive.still).toBe(false));
  });

  it("holds Rive still on calm screens", async () => {
    render(
      <MotionConfig skipAnimations>
        <ScreenMood mood="results">
          <PetAvatar {...props} />
        </ScreenMood>
      </MotionConfig>,
    );
    await vi.waitFor(() => expect(rive.still).toBe(true));
  });

  it("holds Rive still with reduced motion", async () => {
    render(
      <MotionConfig reducedMotion="always">
        <PetAvatar {...props} />
      </MotionConfig>,
    );
    await vi.waitFor(() => expect(rive.still).toBe(true));
  });

  it("switches to Rive once it's ready", async () => {
    const { container } = renderAvatar();
    await vi.waitFor(() =>
      expect(screen.getByRole("img").dataset.renderer).toBe("rive"),
    );
    expect(screen.getByTestId("rive")).toBeDefined();
    expect(container.querySelector("svg")).toBeNull();
  });

  it("shows the SVG avatar while Rive loads", async () => {
    rive.outcome = "loading";
    const { container } = renderAvatar();
    await screen.findByTestId("rive");
    expect(screen.getByRole("img").dataset.renderer).toBe("svg");
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("switches back to SVG when the chosen look needs expanded traits", async () => {
    const { rerender } = renderAvatar();
    await screen.findByTestId("rive");
    await vi.waitFor(() =>
      expect(screen.getByRole("img").dataset.renderer).toBe("rive"),
    );
    rerender(
      <MotionConfig skipAnimations>
        <PetAvatar {...props} coatType={AVATAR_COAT_TYPES.wire} />
      </MotionConfig>,
    );
    expect(screen.getByRole("img").dataset.renderer).toBe("svg");
    expect(screen.queryByTestId("rive")).toBeNull();
  });

  it("keeps the SVG avatar when Rive fails", async () => {
    rive.outcome = "error";
    const { container } = renderAvatar();
    await vi.waitFor(() => expect(rive.mounts).toBe(1));
    await vi.waitFor(() => expect(screen.queryByTestId("rive")).toBeNull());
    expect(screen.getByRole("img").dataset.renderer).toBe("svg");
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("never loads Rive for a species without an artboard", async () => {
    const { container } = renderAvatar({ species: "cat" });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(rive.mounts).toBe(0);
    expect(container.querySelector("svg")).not.toBeNull();
  });
});

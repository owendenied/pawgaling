import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { use, type ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { LiveRoom, RoomContext } from "@/components/avatar/live-room";
import { avatarLabel, derivePetState } from "@/components/avatar/use-pet-state";
import { ScreenMood } from "@/components/design/screen-mood";
import { createMockPets } from "@/lib/mock/pets";

import { PetStage } from "./pet-stage";

const NOW = new Date("2026-11-04T12:30:00+08:00");
const [BANTAY] = createMockPets(NOW);

function renderStill(ui: ReactNode) {
  return render(<MotionConfig skipAnimations>{ui}</MotionConfig>);
}

describe("PetStage", () => {
  it("renders RoomDecor with Manila lighting, bowl, keepsakes, and a labelled avatar photo link", () => {
    const { container } = renderStill(
      <ScreenMood mood="petWorld">
        <PetStage
          pet={BANTAY}
          sky="morning"
          nowIso={NOW.toISOString()}
          profilePhotoUrl="https://example.test/bantay-profile.jpg"
          bowl="half"
          bowlHref={`/recovery?pet=${BANTAY.id}`}
          keepsakes={["medal", "star"]}
          keepsakeLinks={{
            medal: {
              href: `/recovery/galing?pet=${BANTAY.id}&plan=plan-1`,
              label: "Recovery medal: Limping",
            },
            star: {
              href: `/recovery?pet=${BANTAY.id}`,
              label: "Care streak star",
            },
          }}
        />
      </ScreenMood>,
    );

    // 12:30 PM Manila resolves to midday ambient light.
    expect(
      container.querySelector('[data-room-lighting="midday"]'),
    ).not.toBeNull();

    // Wall photo frame is a labelled link to the avatar editor outside aria-hidden.
    const frameLink = screen.getByRole("link", {
      name: "Bantay's photo — edit look",
    });
    expect(frameLink.getAttribute("href")).toBe(
      `/settings/pets/${BANTAY.id}/avatar`,
    );
    expect(frameLink.closest('[aria-hidden="true"]')).toBeNull();
    expect(frameLink.querySelector("img")?.getAttribute("src")).toBe(
      "https://example.test/bantay-profile.jpg",
    );

    // Food bowl and keepsakes are accessible links.
    expect(
      screen
        .getByRole("link", {
          name: "Bantay's food bowl: eating less than usual",
        })
        .getAttribute("href"),
    ).toBe(`/recovery?pet=${BANTAY.id}`);
    expect(
      screen
        .getByRole("link", { name: "Recovery medal: Limping" })
        .getAttribute("href"),
    ).toBe(`/recovery/galing?pet=${BANTAY.id}&plan=plan-1`);
  });

  it("toggles the Compare with photo popover without changing avatarLabel", async () => {
    const expectedAvatarLabel = avatarLabel(
      BANTAY.name,
      derivePetState({ pet: BANTAY }),
    );
    renderStill(
      <ScreenMood mood="petWorld">
        <PetStage
          pet={BANTAY}
          sky="golden"
          profilePhotoUrl="https://example.test/bantay-profile.jpg"
          bowl="full"
        />
      </ScreenMood>,
    );

    // Avatar keeps its exact avatarLabel before opening Compare.
    expect(
      screen.getByRole("img", { name: expectedAvatarLabel }),
    ).toBeDefined();

    const compareButton = screen.getByRole("button", {
      name: "Compare with photo",
    });
    expect(compareButton.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(compareButton);
    expect(compareButton.getAttribute("aria-expanded")).toBe("true");

    const dialog = screen.getByRole("dialog", {
      name: "Compare Bantay with photo",
    });
    expect(dialog).toBeDefined();
    expect(
      screen.getByAltText("Bantay's profile photo").getAttribute("src"),
    ).toBe("https://example.test/bantay-profile.jpg");
    expect(
      screen
        .getByRole("link", { name: "Edit Bantay's look" })
        .getAttribute("href"),
    ).toBe(`/settings/pets/${BANTAY.id}/avatar`);

    // avatarLabel stays unchanged and unique while the comparison popover is open.
    expect(
      screen.getAllByRole("img", { name: expectedAvatarLabel }),
    ).toHaveLength(1);

    // Pressing Escape closes the popover cleanly.
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Compare Bantay with photo" }),
      ).toBeNull(),
    );
  });

  it("shows a calm empty photo state inside Compare when the pet has no profile photo", async () => {
    renderStill(
      <ScreenMood mood="petWorld">
        <PetStage pet={BANTAY} sky="morning" profilePhotoUrl={null} />
      </ScreenMood>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Compare with photo" }));
    expect(screen.getByText("No photo yet")).toBeDefined();
    expect(screen.queryByAltText("Bantay's profile photo")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("hides both room and avatar in emergency mode", () => {
    const { container } = renderStill(
      <ScreenMood mood="emergency">
        <PetStage
          pet={BANTAY}
          sky="morning"
          profilePhotoUrl="https://example.test/bantay-profile.jpg"
          bowl="full"
          keepsakes={["medal"]}
        />
      </ScreenMood>,
    );

    expect(container.querySelector("[data-pet-room]")).toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("LiveRoom", () => {
  function RoomInspector() {
    const ctx = use(RoomContext);
    return (
      <output data-testid="room-ctx">
        {`${ctx.lighting}|${ctx.bowl ?? "none"}|${ctx.keepsakes.join(",")}`}
      </output>
    );
  }

  it("exposes bowl, keepsakes, and lighting through RoomContext", () => {
    render(
      <ScreenMood mood="petWorld">
        <LiveRoom
          pet={BANTAY}
          sky="morning"
          nowIso={NOW.toISOString()}
          bowl="half"
          keepsakes={["medal", "star"]}
        >
          <RoomInspector />
        </LiveRoom>
      </ScreenMood>,
    );
    expect(screen.getByTestId("room-ctx").textContent).toBe(
      "midday|half|medal,star",
    );
  });

  it("steps aside in emergency mode", () => {
    render(
      <ScreenMood mood="emergency">
        <LiveRoom pet={BANTAY} sky="morning" bowl="full" keepsakes={["medal"]}>
          <RoomInspector />
        </LiveRoom>
      </ScreenMood>,
    );
    expect(screen.queryByTestId("room-ctx")).toBeNull();
  });
});

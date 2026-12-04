import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { use, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/(app)/home/actions", () => ({
  saveDailyCheck: vi.fn(),
}));

import { LiveRoom, RoomContext } from "@/components/avatar/live-room";
import { avatarLabel, derivePetState } from "@/components/avatar/use-pet-state";
import { ScreenMood } from "@/components/design/screen-mood";
import { createMockPets } from "@/lib/mock/pets";

import { DailyCheck } from "./daily-check";
import { PetStage } from "./pet-stage";
import { TodayCheckProvider, useTodayCheck } from "./today-check";

const NOW = new Date("2026-11-04T12:30:00+08:00");
const [BANTAY] = createMockPets(NOW);

function renderStill(ui: ReactNode) {
  return render(<MotionConfig skipAnimations>{ui}</MotionConfig>);
}

describe("PetStage", () => {
  it("draws the room in the Manila light, with the photo, bowl and keepsakes as labelled controls", () => {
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

    // 12:30 PM Manila resolves to the midday wall and floor, and the room
    // asks the top bar to clear over it.
    const room = container.querySelector("[data-pet-room]");
    expect(room?.getAttribute("data-room-light")).toBe("midday");
    expect(room?.hasAttribute("data-room-bleed")).toBe(true);

    // The photo on the wall is the pet's real photo and opens the
    // comparison, outside the aria-hidden decoration.
    const photo = screen.getByRole("button", {
      name: "Compare Bantay with photo",
    });
    expect(photo.closest('[aria-hidden="true"]')).toBeNull();
    expect(photo.querySelector("img")?.getAttribute("src")).toBe(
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
      name: "Compare Bantay with photo",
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

  it("leaves the wall bare when the pet has no profile photo", () => {
    const { container } = renderStill(
      <ScreenMood mood="petWorld">
        <PetStage pet={BANTAY} sky="morning" profilePhotoUrl={null} />
      </ScreenMood>,
    );

    // Nothing stands in for a real photo, so there is nothing to compare.
    expect(container.querySelector("[data-room-photo]")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Compare Bantay with photo" }),
    ).toBeNull();
  });

  it("takes the photo down when its link fails", () => {
    const { container } = renderStill(
      <ScreenMood mood="petWorld">
        <PetStage
          pet={BANTAY}
          sky="night"
          profilePhotoUrl="https://example.test/expired.jpg"
        />
      </ScreenMood>,
    );

    const image = container.querySelector("[data-room-photo] img");
    expect(image).not.toBeNull();
    fireEvent.error(image as Element);
    expect(container.querySelector("[data-room-photo]")).toBeNull();
  });

  it("updates the food bowl live when today's daily check is answered", () => {
    const { container } = renderStill(
      <ScreenMood mood="petWorld">
        <TodayCheckProvider initial={null}>
          <PetStage
            pet={BANTAY}
            sky="morning"
            bowl="full"
            bowlHref="#daily-check"
          />
          <DailyCheck petId={BANTAY.id} name={BANTAY.name} saving={false} />
        </TodayCheckProvider>
      </ScreenMood>,
    );

    const energyGroup = screen.getByRole("group", { name: "Energy" });
    const eatingGroup = screen.getByRole("group", { name: "Eating" });

    // Starts full and links to the calm-day daily check card.
    const initialBowl = screen.getByRole("link", {
      name: "Bantay's food bowl: eating normally",
    });
    expect(initialBowl.getAttribute("href")).toBe("#daily-check");
    expect(container.querySelector('[data-bowl="full"]')).not.toBeNull();

    // Answering both Energy and Eating updates the bowl immediately to half.
    fireEvent.click(within(energyGroup).getByRole("radio", { name: "Normal" }));
    fireEvent.click(within(eatingGroup).getByRole("radio", { name: "Less" }));
    expect(
      screen
        .getByRole("link", {
          name: "Bantay's food bowl: eating less than usual",
        })
        .getAttribute("href"),
    ).toBe("#daily-check");
    expect(container.querySelector('[data-bowl="half"]')).not.toBeNull();

    // Switching Eating to "Not eating" flips the bowl to untouched.
    fireEvent.click(
      within(eatingGroup).getByRole("radio", { name: "Not eating" }),
    );
    expect(
      screen.getByRole("link", { name: "Bantay's food bowl: not eating" }),
    ).toBeDefined();
    expect(container.querySelector('[data-bowl="untouched"]')).not.toBeNull();

    // Switching back to "Normal" restores the full bowl and keeps avatarLabel intact.
    fireEvent.click(within(eatingGroup).getByRole("radio", { name: "Normal" }));
    expect(
      screen.getByRole("link", { name: "Bantay's food bowl: eating normally" }),
    ).toBeDefined();
    expect(container.querySelector('[data-bowl="full"]')).not.toBeNull();
    const expectedAvatarLabel = avatarLabel(
      BANTAY.name,
      derivePetState({
        pet: BANTAY,
        today: { energy: "normal", eating: "normal" },
      }),
    );
    expect(
      screen.getByRole("img", { name: expectedAvatarLabel }),
    ).toBeDefined();
  });

  it("derives the initial bowl from TodayCheckProvider and updates on context change", () => {
    function EatingControls() {
      const { setToday } = useTodayCheck();
      return (
        <button
          type="button"
          onClick={() => setToday({ energy: "very_low", eating: "not_eating" })}
        >
          Set not eating
        </button>
      );
    }

    const { container } = renderStill(
      <ScreenMood mood="petWorld">
        <TodayCheckProvider initial={{ energy: "lower", eating: "less" }}>
          <PetStage pet={BANTAY} sky="golden" bowlHref="#daily-check" />
          <EatingControls />
        </TodayCheckProvider>
      </ScreenMood>,
    );

    expect(container.querySelector('[data-bowl="half"]')).not.toBeNull();
    expect(
      screen
        .getByRole("link", {
          name: "Bantay's food bowl: eating less than usual",
        })
        .getAttribute("href"),
    ).toBe("#daily-check");

    fireEvent.click(screen.getByRole("button", { name: "Set not eating" }));
    expect(container.querySelector('[data-bowl="untouched"]')).not.toBeNull();
    expect(
      screen.getByRole("link", { name: "Bantay's food bowl: not eating" }),
    ).toBeDefined();
  });

  it("hides both room and avatar in emergency mode", () => {
    const { container } = renderStill(
      <ScreenMood mood="emergency">
        <TodayCheckProvider initial={{ energy: "lower", eating: "less" }}>
          <PetStage
            pet={BANTAY}
            sky="morning"
            profilePhotoUrl="https://example.test/bantay-profile.jpg"
            bowl="full"
            keepsakes={["medal"]}
          />
        </TodayCheckProvider>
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

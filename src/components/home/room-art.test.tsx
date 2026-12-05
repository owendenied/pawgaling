import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ScreenMood } from "@/components/design/screen-mood";

import {
  BOWL_STATES,
  FoodBowl,
  KeepsakeShelf,
  ROOM_LIGHTINGS,
  RoomAmbientLight,
  RoomDecor,
  WallPolaroid,
  bowlFromEating,
  roomLightingAt,
  roomLightingFromSky,
} from "./room-art";

// Manila is UTC+8 all year, so these read as Manila local times.
const manila = (time: string) => new Date(`2026-11-03T${time}:00+08:00`);

describe("roomLightingAt", () => {
  it.each([
    ["05:30", "morning"],
    ["10:59", "morning"],
    ["11:00", "midday"],
    ["15:29", "midday"],
    ["15:30", "golden"],
    ["17:59", "golden"],
    ["18:00", "evening"],
    ["00:00", "evening"],
    ["05:29", "evening"],
  ] as const)("maps %s in Manila to %s lighting", (time, expected) => {
    expect(roomLightingAt(manila(time))).toBe(expected);
  });

  it("follows Asia/Manila regardless of UTC timestamp", () => {
    // 04:00 UTC is 12:00 PM in Manila (midday).
    expect(roomLightingAt(new Date("2026-11-03T04:00:00Z"))).toBe("midday");
    // 11:00 UTC is 7:00 PM in Manila (evening).
    expect(roomLightingAt(new Date("2026-11-03T11:00:00Z"))).toBe("evening");
  });
});

describe("roomLightingFromSky", () => {
  it("maps the three window skies to matching room lighting", () => {
    expect(roomLightingFromSky("morning")).toBe("morning");
    expect(roomLightingFromSky("golden")).toBe("golden");
    expect(roomLightingFromSky("night")).toBe("evening");
  });
});

describe("bowlFromEating", () => {
  it("maps eating answers to full, half, and untouched", () => {
    expect(bowlFromEating("normal")).toBe("full");
    expect(bowlFromEating("less")).toBe("half");
    expect(bowlFromEating("not_eating")).toBe("untouched");
    expect(bowlFromEating(null)).toBe("full");
    expect(bowlFromEating(undefined)).toBe("full");
  });
});

describe("RoomAmbientLight", () => {
  it.each(ROOM_LIGHTINGS)(
    "renders flat ambient light layer for %s",
    (lighting) => {
      const { container } = render(<RoomAmbientLight lighting={lighting} />);
      const svg = container.querySelector(`[data-room-lighting="${lighting}"]`);
      expect(svg).not.toBeNull();
      expect(svg?.getAttribute("aria-hidden")).toBe("true");
    },
  );
});

describe("FoodBowl", () => {
  it.each(BOWL_STATES)("renders %s bowl fill state", (state) => {
    const { container } = render(<FoodBowl state={state} />);
    expect(container.querySelector(`[data-bowl="${state}"]`)).not.toBeNull();
    expect(
      container.querySelector(`[data-bowl-fill="${state}"]`),
    ).not.toBeNull();
  });

  it("stays decoration", () => {
    const { container } = render(<FoodBowl state="half" />);
    expect(
      container.querySelector("[data-room-bowl]")?.getAttribute("aria-hidden"),
    ).toBe("true");
  });
});

describe("KeepsakeShelf", () => {
  it("renders nothing when no keepsakes are earned", () => {
    const { container } = render(<KeepsakeShelf keepsakes={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders earned keepsakes in canonical order as decoration", () => {
    const { container } = render(
      <KeepsakeShelf keepsakes={["cup", "unknown-item", "medal", "star"]} />,
    );
    expect(
      [...container.querySelectorAll("[data-keepsake]")].map((el) =>
        el.getAttribute("data-keepsake"),
      ),
    ).toEqual(["medal", "star", "cup"]);
    expect(
      container
        .querySelector("[data-keepsake-shelf]")
        ?.getAttribute("aria-hidden"),
    ).toBe("true");
  });
});

describe("WallPolaroid", () => {
  it("renders the profile photo and falls back to illustration on load error", () => {
    const { container } = render(
      <WallPolaroid
        coat="#E8944F"
        caption="Bantay"
        photoUrl="https://example.test/bantay-profile.jpg"
        decorative={false}
      />,
    );
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img?.getAttribute("src")).toBe(
      "https://example.test/bantay-profile.jpg",
    );
    expect(
      container
        .querySelector("[data-frame-photo]")
        ?.getAttribute("data-frame-photo"),
    ).toBe("profile");

    fireEvent.error(img!);
    expect(container.querySelector("img")).toBeNull();
    expect(
      container
        .querySelector("[data-frame-photo]")
        ?.getAttribute("data-frame-photo"),
    ).toBe("illustration");
  });
});

describe("RoomDecor", () => {
  it("draws Galing!'s room as one decorative layer", () => {
    const { container } = render(
      <ScreenMood mood="petWorld">
        <RoomDecor
          sky="golden"
          lighting="golden"
          coat="#E8944F"
          petName="Bantay"
          profilePhotoUrl="https://example.test/bantay.jpg"
          bowl="half"
          keepsakes={["medal"]}
        />
      </ScreenMood>,
    );

    const room = container.querySelector('[data-room-decor="galing"]');
    expect(room?.getAttribute("aria-hidden")).toBe("true");
    expect(room?.querySelector('[data-room-lighting="golden"]')).not.toBeNull();
    expect(room?.querySelector('[data-bowl-fill="half"]')).not.toBeNull();
    expect(room?.querySelector('[data-keepsake="medal"]')).not.toBeNull();
    expect(room?.querySelector("img")?.getAttribute("src")).toBe(
      "https://example.test/bantay.jpg",
    );
  });

  it("hides the entire room decor in emergency mode", () => {
    const { container } = render(
      <ScreenMood mood="emergency">
        <RoomDecor
          sky="morning"
          coat="#E8944F"
          petName="Bantay"
          bowl="full"
          keepsakes={["medal"]}
        />
      </ScreenMood>,
    );
    expect(container.querySelector("[data-room-decor]")).toBeNull();
  });
});

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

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
import { TodayCheckProvider, useTodayCheck } from "./today-check";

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
    const { container } = render(<FoodBowl state={state} petName="Bantay" />);
    expect(container.querySelector(`[data-bowl="${state}"]`)).not.toBeNull();
    expect(
      container.querySelector(`[data-bowl-fill="${state}"]`),
    ).not.toBeNull();
  });

  it("renders as an accessible link when href is given", () => {
    render(
      <FoodBowl
        state="half"
        petName="Bantay"
        href="/recovery?pet=pet-bantay"
      />,
    );
    const link = screen.getByRole("link", {
      name: "Bantay's food bowl: eating less than usual",
    });
    expect(link.getAttribute("href")).toBe("/recovery?pet=pet-bantay");
  });

  it("renders as an accessible button when onTap is given", () => {
    const onTap = vi.fn();
    render(<FoodBowl state="untouched" petName="Mingming" onTap={onTap} />);
    const button = screen.getByRole("button", {
      name: "Mingming's food bowl: not eating",
    });
    fireEvent.click(button);
    expect(onTap).toHaveBeenCalledTimes(1);
  });
});

describe("KeepsakeShelf", () => {
  it("renders nothing when no keepsakes are earned", () => {
    const { container } = render(<KeepsakeShelf keepsakes={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders earned keepsakes in canonical order with recovery links", () => {
    const { container } = render(
      <KeepsakeShelf
        keepsakes={["cup", "unknown-item", "medal", "star"]}
        links={{
          medal: {
            href: "/recovery/galing?pet=pet-1&plan=plan-1",
            label: "Recovery medal: Limping",
          },
          star: {
            href: "/recovery?pet=pet-1",
            label: "Care streak star",
          },
          cup: {
            href: "/recovery/galing?pet=pet-1&plan=plan-2",
            label: "Two-recovery cup: Ear scratch",
          },
        }}
      />,
    );
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(3);
    expect(links[0].getAttribute("href")).toBe(
      "/recovery/galing?pet=pet-1&plan=plan-1",
    );
    expect(links[1].getAttribute("href")).toBe("/recovery?pet=pet-1");
    expect(links[2].getAttribute("href")).toBe(
      "/recovery/galing?pet=pet-1&plan=plan-2",
    );
    expect(
      [...container.querySelectorAll("[data-keepsake]")].map((el) =>
        el.getAttribute("data-keepsake"),
      ),
    ).toEqual(["medal", "star", "cup"]);
  });

  it("triggers onKeepsakeTap when interactive handler is supplied", () => {
    const onTap = vi.fn();
    render(<KeepsakeShelf keepsakes={["medal"]} onKeepsakeTap={onTap} />);
    fireEvent.click(screen.getByRole("button", { name: "Recovery medal" }));
    expect(onTap).toHaveBeenCalledWith("medal");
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
  it("places the framed photo link, keepsakes, and bowl outside aria-hidden", () => {
    const { container } = render(
      <ScreenMood mood="petWorld">
        <RoomDecor
          sky="golden"
          lighting="golden"
          coat="#E8944F"
          petName="Bantay"
          profilePhotoUrl="https://example.test/bantay.jpg"
          photoHref="/settings/pets/pet-1/avatar"
          bowl="full"
          bowlHref="/recovery?pet=pet-1"
          keepsakes={["medal"]}
          keepsakeLinks={{
            medal: {
              href: "/recovery/galing?pet=pet-1&plan=plan-1",
              label: "Recovery medal: Limping",
            },
          }}
        />
      </ScreenMood>,
    );

    const frameLink = screen.getByRole("link", {
      name: "Bantay's photo — edit look",
    });
    expect(frameLink.getAttribute("href")).toBe("/settings/pets/pet-1/avatar");
    expect(frameLink.closest("[aria-hidden='true']")).toBeNull();

    const bowlLink = screen.getByRole("link", {
      name: "Bantay's food bowl: eating normally",
    });
    expect(bowlLink.getAttribute("href")).toBe("/recovery?pet=pet-1");
    expect(bowlLink.closest("[aria-hidden='true']")).toBeNull();

    const medalLink = screen.getByRole("link", {
      name: "Recovery medal: Limping",
    });
    expect(medalLink.closest("[aria-hidden='true']")).toBeNull();

    expect(
      container.querySelector('[data-room-lighting="golden"]'),
    ).not.toBeNull();
  });

  it("updates the RoomDecor bowl state live from TodayCheck answers with #daily-check href", () => {
    function LiveBowlHarness() {
      const { today, setToday } = useTodayCheck();
      return (
        <>
          <RoomDecor
            sky="morning"
            coat="#E8944F"
            petName="Bantay"
            bowl={bowlFromEating(today?.eating)}
            bowlHref="#daily-check"
          />
          <button
            type="button"
            onClick={() => setToday({ energy: "normal", eating: "less" })}
          >
            Eating less
          </button>
          <button
            type="button"
            onClick={() => setToday({ energy: "lower", eating: "not_eating" })}
          >
            Not eating
          </button>
          <button
            type="button"
            onClick={() => setToday({ energy: "normal", eating: "normal" })}
          >
            Eating normal
          </button>
        </>
      );
    }

    const { container } = render(
      <ScreenMood mood="petWorld">
        <TodayCheckProvider initial={null}>
          <LiveBowlHarness />
        </TodayCheckProvider>
      </ScreenMood>,
    );

    const initialLink = screen.getByRole("link", {
      name: "Bantay's food bowl: eating normally",
    });
    expect(initialLink.getAttribute("href")).toBe("#daily-check");
    expect(container.querySelector('[data-bowl-fill="full"]')).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Eating less" }));
    expect(
      screen
        .getByRole("link", {
          name: "Bantay's food bowl: eating less than usual",
        })
        .getAttribute("href"),
    ).toBe("#daily-check");
    expect(container.querySelector('[data-bowl-fill="half"]')).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Not eating" }));
    expect(
      screen.getByRole("link", { name: "Bantay's food bowl: not eating" }),
    ).toBeDefined();
    expect(
      container.querySelector('[data-bowl-fill="untouched"]'),
    ).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Eating normal" }));
    expect(
      screen.getByRole("link", { name: "Bantay's food bowl: eating normally" }),
    ).toBeDefined();
    expect(container.querySelector('[data-bowl-fill="full"]')).not.toBeNull();
  });

  it("hides the entire room decor in emergency mode", () => {
    const { container } = render(
      <ScreenMood mood="emergency">
        <RoomDecor
          sky="morning"
          coat="#E8944F"
          petName="Bantay"
          photoHref="/settings/pets/pet-1/avatar"
          bowl="full"
          keepsakes={["medal"]}
        />
      </ScreenMood>,
    );
    expect(container.querySelector("[data-room-decor]")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });
});

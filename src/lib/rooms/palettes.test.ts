import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { roomBackdrop, roomPalette, SCENE_COLORS } from "./palettes";
import { ROOM_MATERIAL_TOKENS } from "./room-contract";

const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");

describe("SCENE_COLORS", () => {
  it.each(Object.entries(SCENE_COLORS))(
    "%s matches its token in globals.css",
    (name, hex) => {
      const token = new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6});`, "i");
      expect(css.match(token)?.[1]?.toLowerCase()).toBe(hex);
    },
  );

  it("has every token the room's materials use", () => {
    for (const token of Object.values(ROOM_MATERIAL_TOKENS)) {
      expect(SCENE_COLORS).toHaveProperty(token);
    }
  });
});

describe("roomPalette", () => {
  it("colours every material from its token by day", () => {
    const day = roomPalette("morning");
    expect(day.colors.Wall).toBe(SCENE_COLORS.wall);
    expect(day.colors.Sky1).toBe(SCENE_COLORS["sky-morning-1"]);
    expect(day.light).toBe(SCENE_COLORS.white);
    expect(Object.keys(day.colors).sort()).toEqual(
      Object.keys(ROOM_MATERIAL_TOKENS).sort(),
    );
  });

  it("turns the sky golden at golden hour, under a warm light", () => {
    const golden = roomPalette("golden");
    expect(golden.colors.Sky4).toBe(SCENE_COLORS["sky-golden-4"]);
    expect(golden.colors.Rooftop).toBe(SCENE_COLORS.rooftop);
    expect(golden.light).toBe(SCENE_COLORS["papaya-tint"]);
  });

  it("turns the sky, rooftops and tree to night, under a dimmer light", () => {
    const night = roomPalette("night");
    expect(night.colors.Sky1).toBe(SCENE_COLORS["sky-night-1"]);
    expect(night.colors.Rooftop).toBe(SCENE_COLORS["rooftop-night"]);
    expect(night.colors.Leaf).toBe(SCENE_COLORS["tree-night"]);
    // The room itself keeps its colours; only the light dims.
    expect(night.colors.Wall).toBe(SCENE_COLORS.wall);
    expect(night.light).not.toBe(SCENE_COLORS.white);
  });

  it("dims the unlit ceiling with the light", () => {
    expect(roomPalette("morning").colors.Ceiling).toBe(
      SCENE_COLORS["wall-light"],
    );
    const night = roomPalette("night").colors.Ceiling;
    expect(parseInt(night.slice(1, 3), 16)).toBeLessThan(
      parseInt(SCENE_COLORS["wall-light"].slice(1, 3), 16),
    );
  });
});

describe("roomBackdrop", () => {
  it("is the wall and floor indoors, as lit by day", () => {
    expect(roomBackdrop("living-room", "morning")).toEqual({
      top: SCENE_COLORS.wall,
      bottom: SCENE_COLORS.planks,
    });
  });

  it("dims with the night light", () => {
    const { top } = roomBackdrop("entryway", "night");
    expect(top).not.toBe(SCENE_COLORS.wall);
    expect(parseInt(top.slice(1, 3), 16)).toBeLessThan(0xf3);
  });

  it("is the sky over grass in the backyard", () => {
    expect(roomBackdrop("backyard", "golden").top).toBe(
      SCENE_COLORS["sky-golden-2"],
    );
    expect(roomBackdrop("backyard", "morning").bottom).toBe(
      SCENE_COLORS["leaf-light"],
    );
  });
});

import { describe, expect, it } from "vitest";

import {
  clampView,
  FULL_VIEW,
  MAX_ZOOM,
  nearestTurn,
  panBy,
  regionTurn,
  viewCrop,
  zoomAt,
} from "./exam-view";

describe("zoomAt", () => {
  it("zooms about the middle by default", () => {
    expect(zoomAt(FULL_VIEW, 2)).toEqual({ zoom: 2, x: 0.5, y: 0.5 });
  });

  it("keeps the point under the finger still", () => {
    const view = zoomAt(FULL_VIEW, 2, { x: 0.25, y: 0.25 });
    // The full picture's (0.25, 0.25) is still a quarter in from the top left.
    expect(view.zoom).toBe(2);
    expect(view.x + (0.25 - 0.5) / view.zoom).toBeCloseTo(0.25);
    expect(view.y + (0.25 - 0.5) / view.zoom).toBeCloseTo(0.25);
  });

  it("stays between the whole pet and the closest zoom", () => {
    expect(zoomAt(FULL_VIEW, 0.5).zoom).toBe(1);
    expect(zoomAt(FULL_VIEW, 10).zoom).toBe(MAX_ZOOM);
  });

  it("zooming all the way out centres the whole pet again", () => {
    const close = zoomAt(FULL_VIEW, 3, { x: 0.9, y: 0.1 });
    expect(zoomAt(close, 1 / 3)).toEqual(FULL_VIEW);
  });
});

describe("panBy", () => {
  it("moves the picture with the finger", () => {
    const view = panBy({ zoom: 2, x: 0.5, y: 0.5 }, 0, 0.1);
    expect(view.y).toBeCloseTo(0.45);
  });

  it("can't drag the picture off its edge", () => {
    expect(panBy({ zoom: 2, x: 0.5, y: 0.5 }, 0, -5).y).toBeCloseTo(0.75);
    expect(panBy(FULL_VIEW, 0.3, 0.3)).toEqual(FULL_VIEW);
  });
});

describe("viewCrop", () => {
  it("has no crop when the whole pet shows", () => {
    expect(viewCrop(FULL_VIEW, 400, 300)).toBeNull();
  });

  it("crops the zoomed part in pixels", () => {
    expect(viewCrop({ zoom: 2, x: 0.25, y: 0.75 }, 400, 300)).toEqual({
      x: 0,
      y: 150,
      width: 200,
      height: 150,
    });
  });

  it("keeps the crop inside the picture", () => {
    expect(clampView({ zoom: 2, x: 0, y: 1 })).toEqual({
      zoom: 2,
      x: 0.25,
      y: 0.75,
    });
  });
});

describe("regionTurn", () => {
  it("faces the owner for the head and chest", () => {
    for (const region of ["head", "eyes", "ears", "mouth", "chest"] as const) {
      expect(regionTurn(region)).toBe(0);
    }
  });

  it("shows each leg from its own side, and the tail from behind", () => {
    expect(regionTurn("front_left_leg")).toBeLessThan(0);
    expect(regionTurn("front_right_leg")).toBeGreaterThan(0);
    expect(Math.abs(regionTurn("back_left_leg"))).toBeGreaterThan(Math.PI / 2);
    expect(Math.sign(regionTurn("back_left_leg"))).toBe(
      Math.sign(regionTurn("front_left_leg")),
    );
    expect(Math.abs(regionTurn("tail"))).toBeCloseTo(Math.PI);
  });
});

describe("nearestTurn", () => {
  it("goes the short way round", () => {
    expect(nearestTurn(0, Math.PI / 4)).toBeCloseTo(Math.PI / 4);
    expect(nearestTurn(2 * Math.PI, Math.PI / 4)).toBeCloseTo(
      2 * Math.PI + Math.PI / 4,
    );
    expect(nearestTurn(-2 * Math.PI, 0)).toBeCloseTo(-2 * Math.PI);
  });

  it("is never more than half a turn from where the pet is", () => {
    for (const current of [-7, -3.2, 0, 1, 4.5, 13]) {
      for (const target of [0, Math.PI / 4, Math.PI, -Math.PI / 2]) {
        expect(
          Math.abs(nearestTurn(current, target) - current),
        ).toBeLessThanOrEqual(Math.PI + 1e-9);
      }
    }
  });
});

import { describe, expect, it } from "vitest";

import {
  CAT_SCENE,
  clientToScene,
  lookTarget,
  PET_SCENE,
  pressTarget,
  sceneToClient,
} from "./room-pointer";

// Contain fits the artboard by height and centres it horizontally.
const rect = { left: 100, top: 50, width: 480, height: 206 };
const home = { x: 1200, facing: 1 as const };

describe("compact cat interaction", () => {
  it("leaves the space above the smaller cat empty", () => {
    expect(pressTarget({ x: 1200, y: 650 }, home, CAT_SCENE)).toEqual({
      kind: "none",
    });
    expect(pressTarget({ x: 1200, y: 650 }, home).kind).toBe("pet");
  });

  it("keeps head pats and floor travel in their separate zones", () => {
    expect(pressTarget({ x: 1300, y: 1030 }, home, CAT_SCENE).kind).toBe("pet");
    expect(pressTarget({ x: 1200, y: 2000 }, home, CAT_SCENE)).toEqual({
      kind: "floor",
      point: { x: 1200, y: 2000 },
    });
  });

  it("pulls distant gaze into the smaller cat's cursor zone in both directions", () => {
    for (const facing of [1, -1] as const) {
      const pet = { ...home, facing };
      const origin = {
        x: pet.x + facing * CAT_SCENE.lookOriginDx,
        y: CAT_SCENE.lookOriginY,
      };
      const point = lookTarget(
        { x: origin.x + facing * 4000, y: origin.y },
        pet,
        CAT_SCENE,
      );
      expect(point.x).toBeCloseTo(origin.x + facing * CAT_SCENE.lookReach);
      expect(point.y).toBe(origin.y);
    }
  });
});

describe("clientToScene / sceneToClient", () => {
  it("maps the canvas with contain, bottom centre", () => {
    // At scale 0.1 the 240-wide walkable stage is centred in the 480 width.
    expect(clientToScene(rect, 220, 256)).toEqual({ x: 0, y: 2060 });
    expect(clientToScene(rect, 340, 50)).toEqual({ x: 1200, y: 0 });
  });

  it("maps positions outside the canvas outside the artboard", () => {
    const point = clientToScene(rect, 0, 256);
    expect(point?.x).toBeLessThan(0);
  });

  it("maps the padded artboard to the floor's local coordinates when width limits the fit", () => {
    const narrow = { left: 10, top: 0, width: 336, height: 300 };
    expect(clientToScene(narrow, 58, 94)).toEqual({ x: 0, y: 0 });
    expect(
      sceneToClient(narrow, { x: PET_SCENE.homeX, y: PET_SCENE.floorY }),
    ).toEqual({ clientX: 178, clientY: 281 });
  });

  it("round-trips", () => {
    const point = { x: 1750, y: 1600 };
    const { clientX, clientY } = sceneToClient(rect, point);
    const back = clientToScene(rect, clientX, clientY);
    expect(back?.x).toBeCloseTo(point.x);
    expect(back?.y).toBeCloseTo(point.y);
  });

  it("returns null for a canvas with no size", () => {
    expect(clientToScene({ ...rect, width: 0 }, 10, 10)).toBeNull();
  });
});

describe("lookTarget", () => {
  it("keeps a nearby cursor where it is", () => {
    const point = { x: 1400, y: 900 };
    expect(lookTarget(point, home)).toEqual(point);
  });

  it("pulls a far cursor in, in the same direction", () => {
    const far = lookTarget({ x: -5000, y: PET_SCENE.lookOriginY }, home);
    const originX = home.x + PET_SCENE.lookOriginDx;
    expect(far.y).toBeCloseTo(PET_SCENE.lookOriginY);
    expect(originX - far.x).toBeCloseTo(PET_SCENE.lookReach);
  });

  it("follows the pet's facing", () => {
    const left = { x: 1200, facing: -1 as const };
    const point = lookTarget({ x: 0, y: 0 }, left);
    expect(point.x).toBeLessThan(left.x - PET_SCENE.lookOriginDx);
  });
});

describe("pressTarget", () => {
  it("passes a press on the pet through as it is", () => {
    const point = { x: 1200, y: 1200 };
    expect(pressTarget(point, home)).toEqual({ kind: "pet", point });
  });

  it("turns a press beside the pet into a floor click at that x", () => {
    expect(pressTarget({ x: 2000, y: 400 }, home)).toEqual({
      kind: "floor",
      point: { x: 2000, y: PET_SCENE.floorY },
    });
  });

  it("keeps a far press inside the floor zone", () => {
    const target = pressTarget({ x: -3000, y: 1900 }, home);
    expect(target).toEqual({
      kind: "floor",
      point: { x: PET_SCENE.floorMinX, y: PET_SCENE.floorY },
    });
  });

  it("ignores a press straight above the pet", () => {
    expect(pressTarget({ x: 1200, y: 100 }, home)).toEqual({ kind: "none" });
  });

  it("lets a nearby floor tap walk a short distance beneath the paws", () => {
    const point = { x: home.x + 200, y: PET_SCENE.petBottom + 60 };
    const target = pressTarget(point, home);
    expect(target.kind).toBe("floor");
    if (target.kind === "floor") {
      expect(target.point.x).toBe(point.x);
      expect(target.point.y).toBeGreaterThan(PET_SCENE.petBottom);
    }
  });

  it("follows the pet when it has walked", () => {
    const walked = { x: 1750, facing: 1 as const };
    expect(pressTarget({ x: 1750, y: 1200 }, walked).kind).toBe("pet");
    expect(pressTarget({ x: 1000, y: 1200 }, walked).kind).toBe("floor");
  });
});

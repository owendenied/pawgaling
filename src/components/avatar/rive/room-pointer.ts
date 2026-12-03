/**
 * Maps the pointer anywhere in the pet's room onto the Rive pet scene's own
 * pointer zones, so the scene can answer it: the eyes follow the cursor,
 * a press on the pet pokes or pats it, and a press anywhere else in the
 * room walks the pet that way (or runs, when it's far).
 *
 * The canvas only covers the pet's own box, and the scene's zones are
 * small (the eyes' zone is around the head; the floor zone is a band
 * level with the legs), so raw positions mostly miss them. These helpers
 * work in artboard units and are shared by `dog.riv` and `cat.riv`, which
 * are built from the same rig.
 */

/** Where the zones sit in both pet scenes, in artboard units. */
export const PET_SCENE = {
  width: 3360,
  height: 2060,
  // Floor and character positions are local to the stage inside the artboard.
  // Both sides reserve room for ears, paws and tails during a running turn.
  stageLeft: 480,
  homeX: 1200,
  /**
   * A height inside the floor zone, which spans the full width from
   * y 1680 to 2060 (the scene's 300 of headroom above it included). The
   * zones beside the pet move with it, so only this one reaches the
   * whole room.
   */
  floorY: 1870,
  floorMinX: 20,
  floorMaxX: 2380,
  /** The pet's drawn body around its position, tail and ears included. */
  petHalfWidth: 480,
  /** The drawn pet leans a little towards its tail. */
  petTailShift: 60,
  petTop: 520,
  petBottom: 1960,
  /** The eyes' origin, relative to the pet's position. */
  lookOriginDx: 120,
  lookOriginY: 920,
  /**
   * How far from the eyes a look may land and stay inside the eyes' zone
   * (an ellipse of at least 510 around them). The eyes turn fully at
   * about 210, so a clamped look still points the same way.
   */
  lookReach: 400,
} as const;

/** The cat keeps the shared floor, but its compact rig sits lower than the dog. */
export const CAT_SCENE = {
  ...PET_SCENE,
  petHalfWidth: 420,
  petTailShift: 35,
  petTop: 740,
  lookOriginDx: 106,
  lookOriginY: 1034,
  lookReach: 350,
} as const;

type InteractionGeometry = {
  [Key in keyof typeof PET_SCENE]: number;
};

export interface ScenePoint {
  x: number;
  y: number;
}

/** Where the pet stands (`characterX`) and which way it faces. */
export interface PetPlace {
  x: number;
  facing: 1 | -1;
}

export interface CanvasRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The canvas draws the artboard with `Fit.Contain`, bottom centre. */
function placement(rect: CanvasRect) {
  const scale = Math.min(
    rect.width / PET_SCENE.width,
    rect.height / PET_SCENE.height,
  );
  return {
    scale,
    left:
      rect.left +
      (rect.width - PET_SCENE.width * scale) / 2 +
      PET_SCENE.stageLeft * scale,
    top: rect.top + rect.height - PET_SCENE.height * scale,
  };
}

/**
 * Converts a page position to artboard units. Positions outside the
 * canvas map outside the artboard. Returns `null` for an empty canvas.
 */
export function clientToScene(
  rect: CanvasRect,
  clientX: number,
  clientY: number,
): ScenePoint | null {
  const { scale, left, top } = placement(rect);
  if (!(scale > 0)) return null;
  return { x: (clientX - left) / scale, y: (clientY - top) / scale };
}

/** Converts artboard units back to a page position on the canvas. */
export function sceneToClient(
  rect: CanvasRect,
  point: ScenePoint,
): { clientX: number; clientY: number } {
  const { scale, left, top } = placement(rect);
  return { clientX: left + point.x * scale, clientY: top + point.y * scale };
}

/**
 * Where to point the scene's cursor so the eyes look at `point`: the same
 * direction from the eyes, pulled in close enough to stay in their zone.
 */
export function lookTarget(
  point: ScenePoint,
  pet: PetPlace,
  scene: InteractionGeometry = PET_SCENE,
): ScenePoint {
  const originX = pet.x + pet.facing * scene.lookOriginDx;
  const originY = scene.lookOriginY;
  const dx = point.x - originX;
  const dy = point.y - originY;
  const distance = Math.hypot(dx, dy);
  const pull = distance > scene.lookReach ? scene.lookReach / distance : 1;
  return { x: originX + dx * pull, y: originY + dy * pull };
}

export type PressTarget =
  /** On the pet: passed on as it is, for its poke and pat zones. */
  | { kind: "pet"; point: ScenePoint }
  /** Elsewhere in the room: a floor click at the same x. */
  | { kind: "floor"; point: ScenePoint }
  /** Straight above the pet: no walk to make, and no poke. */
  | { kind: "none" };

/** Decides what a press at `point` means to the pet scene. */
export function pressTarget(
  point: ScenePoint,
  pet: PetPlace,
  scene: InteractionGeometry = PET_SCENE,
): PressTarget {
  const centre = pet.x - pet.facing * scene.petTailShift;
  const level = Math.abs(point.x - centre) < scene.petHalfWidth;
  if (level && point.y > scene.petTop && point.y < scene.petBottom) {
    return { kind: "pet", point };
  }
  if (level && point.y < scene.petBottom) return { kind: "none" };
  const x = Math.min(scene.floorMaxX, Math.max(scene.floorMinX, point.x));
  // A tap on the open floor below the paws can be a short walk. Keep its
  // forwarded event below the body, where it cannot also trigger a poke.
  const y = level ? scene.petBottom + 40 : scene.floorY;
  return { kind: "floor", point: { x, y } };
}

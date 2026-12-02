import { PET_SCENE } from "./room-pointer";

/**
 * Where a Rive pet's canvas (or a still of it) sits around the pet's 6:5
 * box. The scene keeps headroom for the celebrate jump (23% above the box)
 * and 480 units on each side for ears and tails in a running turn, so it
 * overhangs the box: the resting pet then fills the box as the drawn pet
 * does (feet near the floor).
 */
export const SCENE_FRAME_CLASS =
  "absolute right-[-36%] bottom-[-4%] left-[-46%] h-[123%]";

/** Width over height of that frame: (1 + 0.46 + 0.36) / (1.23 × 5/6). */
export const SCENE_FRAME_ASPECT = 1.82 / (1.23 * (5 / 6));

/**
 * Where the artboard lands in a frame of the given size, as the canvas
 * draws it (`Fit.Contain`, bottom centre).
 *
 * @param width - Frame width in pixels.
 * @param height - Frame height in pixels.
 * @returns Pixels per artboard unit, and the artboard's top-left corner.
 */
export function artboardInFrame(width: number, height: number) {
  const scale = Math.min(width / PET_SCENE.width, height / PET_SCENE.height);
  return {
    scale,
    left: (width - PET_SCENE.width * scale) / 2,
    top: height - PET_SCENE.height * scale,
  };
}

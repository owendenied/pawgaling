let canDraw: boolean | undefined;

/**
 * Whether this browser can draw the 3D pet: WebGL 2, without the browser
 * warning that it would be slow (software rendering, a blocked GPU). Asked
 * once per page load; the test canvas is released straight away.
 *
 * @returns False on the server, in tests (jsdom has no WebGL) and on
 *   devices that should keep the SVG pet.
 */
export function canDraw3d(): boolean {
  if (canDraw !== undefined) return canDraw;
  if (
    typeof window === "undefined" ||
    typeof WebGL2RenderingContext === "undefined"
  ) {
    return false;
  }
  try {
    const context = document
      .createElement("canvas")
      .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    canDraw = context !== null;
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    canDraw = false;
  }
  return canDraw;
}

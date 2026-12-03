import { useSyncExternalStore } from "react";

let supported: boolean | undefined;

/**
 * Whether this browser can draw the Rive pets (they need WebGL2). Checked
 * once per visit with a throwaway context, released at once so it doesn't
 * count against the browser's limit on live contexts.
 *
 * @returns True when a WebGL2 context can be made.
 */
export function riveSupported(): boolean {
  supported ??= probe();
  return supported;
}

function probe(): boolean {
  if (
    typeof document === "undefined" ||
    typeof WebGL2RenderingContext === "undefined"
  ) {
    return false;
  }
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return context !== null;
  } catch {
    return false;
  }
}

const never = () => () => {};

/**
 * `riveSupported` for components: `null` on the server and while
 * hydrating, so the first client render matches the server's.
 *
 * @returns True or false in the browser, `null` before it's known.
 */
export function useRiveSupported(): boolean | null {
  return useSyncExternalStore(never, riveSupported, () => null);
}

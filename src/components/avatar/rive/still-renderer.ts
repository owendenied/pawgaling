import {
  Alignment,
  EventType,
  Fit,
  Layout,
  Rive,
} from "@rive-app/react-webgl2";

import { AVATAR_BUILDS, AVATAR_FIGURES } from "@/lib/types/pet";

import { applyRiveValues } from "./apply-values";
import type { RivePetConfig, RivePetValues } from "./pet-view-model";
import { loadRiveFile } from "./rive-file-cache";
import { SCENE_FRAME_ASPECT } from "./scene-frame";

/** A still's width in pixels: sharp on a large stage at 2× pixel density. */
export const STILL_WIDTH = 1440;
const STILL_HEIGHT = Math.round(STILL_WIDTH / SCENE_FRAME_ASPECT);
// Long enough for a slow phone to draw the scene; a hung render fails.
// Only time on screen counts: a background tab draws no frames.
const RENDER_TIMEOUT_MS = 15_000;
// Cat stance (Stand -> Sit Down -> Seated) takes ~480 ms; figure and build
// blends take 180–200 ms. Waiting for those transitions ensures reduced-motion
// stills and pet thumbnails match the live scene.
const SEATED_SETTLE_MS = 650;
const PROPORTION_SETTLE_MS = 300;

function settleDurationMs(values: RivePetValues): number {
  const { figure, build } = values.numbers;
  if (figure === AVATAR_FIGURES.seated) return SEATED_SETTLE_MS;
  if (figure !== AVATAR_FIGURES.side || build !== AVATAR_BUILDS.medium) {
    return PROPORTION_SETTLE_MS;
  }
  return 0;
}

let queue: Promise<unknown> = Promise.resolve();

/**
 * Draws one pet with its Rive scene, off screen, and returns the picture:
 * the whole scene, framed as the live canvas frames it, so a still can
 * stand exactly where the live pet will appear. Renders run one at a
 * time, so a page with several pets never holds several scenes at once.
 *
 * @param config - The species' scene.
 * @param values - The pet's view model values (`rivePetValues`).
 * @returns A WebP (or PNG, where the browser can't encode WebP) image.
 */
export function renderSceneStill(
  config: RivePetConfig,
  values: RivePetValues,
): Promise<Blob> {
  const run = queue.then(() => renderNow(config, values));
  queue = run.catch(() => undefined);
  return run;
}

async function renderNow(
  config: RivePetConfig,
  values: RivePetValues,
): Promise<Blob> {
  const file = await loadRiveFile(config.src);
  // Rive draws on animation frames, which a background tab doesn't get.
  await whenVisible();
  const canvas = document.createElement("canvas");
  canvas.width = STILL_WIDTH;
  canvas.height = STILL_HEIGHT;
  // Keep a non-zero layout box while rendering: Rive's ResizeObserver flags a
  // detached canvas as 0x0 after frame 1 and skips every draw after that,
  // freezing blended transitions (Seated, Stocky, Size) on frame 0.
  canvas.style.cssText = `position:fixed;left:-99999px;top:0;width:${STILL_WIDTH}px;height:${STILL_HEIGHT}px;pointer-events:none;visibility:hidden;`;
  document.body.append(canvas);

  return new Promise<Blob>((resolve, reject) => {
    let rive: Rive | null = null;
    let settled = false;
    const finish = (error: Error | null, blob?: Blob) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      rive?.cleanup();
      canvas.remove();
      if (blob) resolve(blob);
      else reject(error ?? new Error("The still came out empty"));
    };
    const timeOut = () => {
      if (document.hidden) {
        // Hidden mid-draw: the frames resume when the tab is back.
        timer = setTimeout(timeOut, RENDER_TIMEOUT_MS);
      } else {
        finish(new Error(`Timed out drawing ${config.src}`));
      }
    };
    let timer = setTimeout(timeOut, RENDER_TIMEOUT_MS);

    rive = new Rive({
      riveFile: file,
      canvas,
      artboard: config.artboard,
      stateMachine: config.stateMachine,
      autoplay: true,
      autoBind: false,
      // Draw through the shared WebGL context into a plain 2D canvas, as
      // the live pets do: no context of its own, and a canvas that keeps
      // its picture for `toBlob`.
      useOffscreenRenderer: true,
      shouldDisableRiveListeners: true,
      layout: new Layout({
        fit: Fit.Contain,
        alignment: Alignment.BottomCenter,
      }),
      onLoadError: () => finish(new Error(`Couldn't draw ${config.src}`)),
      onLoad: () => {
        const scene = rive;
        if (!scene) return;
        // The same start as the live pet: the scene's own default instance
        // with the pet's values on top (see rive-pet.tsx).
        const model = scene.viewModelByName(config.viewModel);
        const instance = model?.defaultInstance() ?? model?.instance();
        if (!instance) {
          finish(new Error(`No ${config.viewModel} view model`));
          return;
        }
        applyRiveValues(instance, values);
        scene.bindViewModelInstance(instance);
        // Bindings take effect on the first advance and show on the frame
        // it draws; the second advance comes after that frame. Seated and
        // non-default proportions also wait for Rive's actual elapsed time
        // to cover their blend/sit transition before reading the canvas.
        let advances = 0;
        let simulatedMs = 0;
        const settleMs = settleDurationMs(values);
        const onAdvance = (event: { data?: unknown }) => {
          if (typeof event.data === "number" && Number.isFinite(event.data)) {
            simulatedMs += Math.min(event.data * 1000, 100);
          }
          advances += 1;
          if (advances < 2) return;
          if (settleMs > 0 && simulatedMs < settleMs) return;
          scene.off(EventType.Advance, onAdvance);
          // Capture after this advance's draw + flush finishes.
          setTimeout(() => {
            if (settled) return;
            scene.stopRendering();
            canvas.toBlob(
              (blob) => finish(null, blob ?? undefined),
              "image/webp",
              0.92,
            );
          }, 0);
        };
        scene.on(EventType.Advance, onAdvance);
      },
    });
  });
}

function whenVisible(): Promise<void> {
  if (!document.hidden) return Promise.resolve();
  return new Promise((resolve) => {
    const check = () => {
      if (document.hidden) return;
      document.removeEventListener("visibilitychange", check);
      resolve();
    };
    document.addEventListener("visibilitychange", check);
  });
}

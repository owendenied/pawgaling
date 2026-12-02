/** A face bounding box in frame pixel coordinates (origin top-left). */
export interface FaceRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Options that control how detected face regions are obscured on a canvas. */
export interface BlurRegionOptions {
  /**
   * Extra margin added on each side as a fraction of the detected width
   * and height, so hair, jaw and slight frame-to-frame motion stay covered.
   * Defaults to 0.2 (20% on each side).
   */
  paddingRatio?: number;
  /** CSS blur radius in pixels when 2D canvas filters are supported. */
  blurPx?: number;
  /** Pixel block size used by the mosaic fallback when canvas filters aren't available. */
  pixelBlockSize?: number;
}

/** Minimal face detector shape compatible with MediaPipe's `FaceDetector`. */
export interface FaceBlurrer {
  /** Returns detected human face regions for the given canvas frame. */
  detectFrame: (
    source: HTMLCanvasElement | OffscreenCanvas,
    timestampMs: number,
  ) => FaceRegion[];
  /** Releases underlying WASM/WebGL resources. */
  close: () => void;
}

/** Options for loading the on-device MediaPipe face detector. */
export interface CreateFaceBlurrerOptions {
  /** Self-hosted directory containing MediaPipe vision WASM files. */
  wasmBasePath?: string;
  /** Self-hosted path to the BlazeFace `.tflite` model file. */
  modelAssetPath?: string;
  /** Minimum confidence score (0–1) for a face detection. Defaults to 0.5. */
  minDetectionConfidence?: number;
  /** Timeout in ms when checking if local model assets are hosted. */
  assetCheckTimeoutMs?: number;
}

/** Summary of on-phone face blurring for a single prepared video clip. */
export type FaceBlurOutcome = "blurred" | "checked" | "skipped";

export interface FaceBlurSummary {
  outcome: FaceBlurOutcome;
  framesWithFaces: number;
  regionsBlurred: number;
}

/** Minimal detection shape accepted from MediaPipe `FaceDetectorResult`. */
export interface RawFaceDetection {
  boundingBox?: {
    originX: number;
    originY: number;
    width: number;
    height: number;
  };
}

/** Minimal 2D context surface needed by `blurRegionsOnCanvas`. */
export type BlurCanvasContext = Pick<
  CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  "save" | "restore" | "beginPath" | "rect" | "clip" | "drawImage" | "fillRect"
> & {
  filter?: string;
  fillStyle: string | CanvasGradient | CanvasPattern;
  getImageData?: (sx: number, sy: number, sw: number, sh: number) => ImageData;
  putImageData?: (imageData: ImageData, dx: number, dy: number) => void;
};

/** Default self-hosted paths so face detection never requires external CDNs. */
export const DEFAULT_MEDIAPIPE_WASM_PATH = "/mediapipe/wasm";
export const DEFAULT_MEDIAPIPE_FACE_MODEL_PATH =
  "/mediapipe/blaze_face_short_range.tflite";

const DEFAULT_PADDING_RATIO = 0.2;
const DEFAULT_BLUR_PX = 18;
const DEFAULT_PIXEL_BLOCK_SIZE = 12;
const DEFAULT_MIN_CONFIDENCE = 0.5;
const DEFAULT_ASSET_CHECK_TIMEOUT_MS = 2500;
const FALLBACK_MASK_COLOR = "rgb(43 40 64)";

/**
 * Expands a face bounding box by `paddingRatio` on each side and clamps it
 * inside `[0, frameWidth] x [0, frameHeight]`.
 *
 * @param region - Raw detected bounding box in pixels.
 * @param frameWidth - Width of the video frame in pixels.
 * @param frameHeight - Height of the video frame in pixels.
 * @param paddingRatio - Fraction of width/height added to each edge.
 * @returns The clamped integer region, or `null` if invalid or empty.
 */
export function expandAndClampRegion(
  region: FaceRegion,
  frameWidth: number,
  frameHeight: number,
  paddingRatio: number = DEFAULT_PADDING_RATIO,
): FaceRegion | null {
  if (
    !Number.isFinite(frameWidth) ||
    !Number.isFinite(frameHeight) ||
    frameWidth <= 0 ||
    frameHeight <= 0
  ) {
    return null;
  }
  if (
    !Number.isFinite(region.x) ||
    !Number.isFinite(region.y) ||
    !Number.isFinite(region.width) ||
    !Number.isFinite(region.height) ||
    region.width <= 0 ||
    region.height <= 0
  ) {
    return null;
  }

  const ratio = Number.isFinite(paddingRatio) ? Math.max(0, paddingRatio) : 0;
  const padX = region.width * ratio;
  const padY = region.height * ratio;

  const left = Math.max(0, Math.floor(region.x - padX));
  const top = Math.max(0, Math.floor(region.y - padY));
  const right = Math.min(frameWidth, Math.ceil(region.x + region.width + padX));
  const bottom = Math.min(
    frameHeight,
    Math.ceil(region.y + region.height + padY),
  );

  const width = right - left;
  const height = bottom - top;
  if (width <= 0 || height <= 0) return null;

  return { x: left, y: top, width, height };
}

/**
 * Extracts valid pixel bounding boxes from MediaPipe `Detection[]` results.
 *
 * @param detections - Raw detections returned by MediaPipe FaceDetector.
 * @returns Clean list of valid `FaceRegion` rectangles.
 */
export function toFaceRegions(
  detections: readonly RawFaceDetection[],
): FaceRegion[] {
  const regions: FaceRegion[] = [];
  for (const detection of detections) {
    const box = detection.boundingBox;
    if (!box) continue;
    if (
      !Number.isFinite(box.originX) ||
      !Number.isFinite(box.originY) ||
      !Number.isFinite(box.width) ||
      !Number.isFinite(box.height) ||
      box.width <= 0 ||
      box.height <= 0
    ) {
      continue;
    }
    regions.push({
      x: box.originX,
      y: box.originY,
      width: box.width,
      height: box.height,
    });
  }
  return regions;
}

/**
 * Checks whether a 2D canvas context supports `ctx.filter` for CSS blur.
 */
function supportsCanvasBlurFilter(ctx: BlurCanvasContext): boolean {
  if (typeof ctx.filter !== "string") return false;
  const previous = ctx.filter;
  try {
    ctx.filter = "blur(1px)";
    const supported = ctx.filter !== "none" && ctx.filter.includes("blur");
    ctx.filter = previous;
    return supported;
  } catch {
    return false;
  }
}

/**
 * Pixelates a clamped region in place when `ctx.filter` isn't available.
 * Returns true if pixelation succeeded, false if `getImageData` failed.
 */
function pixelateRegion(
  ctx: BlurCanvasContext,
  region: FaceRegion,
  blockSize: number,
): boolean {
  if (!ctx.getImageData || !ctx.putImageData) return false;
  try {
    const imageData = ctx.getImageData(
      region.x,
      region.y,
      region.width,
      region.height,
    );
    const { data, width, height } = imageData;
    const step = Math.max(4, Math.round(blockSize));

    for (let by = 0; by < height; by += step) {
      const yEnd = Math.min(height, by + step);
      for (let bx = 0; bx < width; bx += step) {
        const xEnd = Math.min(width, bx + step);
        let r = 0;
        let g = 0;
        let b = 0;
        let a = 0;
        let count = 0;

        for (let y = by; y < yEnd; y++) {
          for (let x = bx; x < xEnd; x++) {
            const idx = (y * width + x) * 4;
            r += data[idx];
            g += data[idx + 1];
            b += data[idx + 2];
            a += data[idx + 3];
            count++;
          }
        }

        if (count === 0) continue;
        const avgR = Math.round(r / count);
        const avgG = Math.round(g / count);
        const avgB = Math.round(b / count);
        const avgA = Math.round(a / count);

        for (let y = by; y < yEnd; y++) {
          for (let x = bx; x < xEnd; x++) {
            const idx = (y * width + x) * 4;
            data[idx] = avgR;
            data[idx + 1] = avgG;
            data[idx + 2] = avgB;
            data[idx + 3] = avgA;
          }
        }
      }
    }

    ctx.putImageData(imageData, region.x, region.y);
    return true;
  } catch {
    return false;
  }
}

/**
 * Blurs every valid face region on a 2D canvas context.
 *
 * Uses `ctx.filter = "blur(...)"` clipped to each padded region when
 * supported, falls back to block pixelation via `getImageData` when
 * canvas filters are unavailable, and falls back to an opaque mask block
 * if pixel reads fail — so a detected face is never left clear.
 *
 * @param ctx - 2D canvas context holding the current frame.
 * @param source - Image source matching the current frame dimensions.
 * @param frameWidth - Width of the canvas in pixels.
 * @param frameHeight - Height of the canvas in pixels.
 * @param regions - Detected face regions in frame pixel coordinates.
 * @param options - Optional padding, blur radius, and mosaic block size.
 * @returns The number of regions obscured.
 */
export function blurRegionsOnCanvas(
  ctx: BlurCanvasContext,
  source: CanvasImageSource,
  frameWidth: number,
  frameHeight: number,
  regions: readonly FaceRegion[],
  options: BlurRegionOptions = {},
): number {
  if (regions.length === 0) return 0;

  const paddingRatio = options.paddingRatio ?? DEFAULT_PADDING_RATIO;
  const blurPx = Math.max(2, Math.round(options.blurPx ?? DEFAULT_BLUR_PX));
  const pixelBlockSize = options.pixelBlockSize ?? DEFAULT_PIXEL_BLOCK_SIZE;
  const useFilter = supportsCanvasBlurFilter(ctx);

  let blurred = 0;

  for (const rawRegion of regions) {
    const region = expandAndClampRegion(
      rawRegion,
      frameWidth,
      frameHeight,
      paddingRatio,
    );
    if (!region) continue;

    ctx.save();
    try {
      ctx.beginPath();
      ctx.rect(region.x, region.y, region.width, region.height);
      ctx.clip();

      if (useFilter) {
        // Sample slightly beyond the clip rectangle so the blur kernel
        // pulls neighboring frame pixels rather than transparent edges.
        const sx = Math.max(0, region.x - blurPx);
        const sy = Math.max(0, region.y - blurPx);
        const sRight = Math.min(frameWidth, region.x + region.width + blurPx);
        const sBottom = Math.min(
          frameHeight,
          region.y + region.height + blurPx,
        );
        const sw = sRight - sx;
        const sh = sBottom - sy;
        ctx.filter = `blur(${blurPx}px)`;
        ctx.drawImage(source, sx, sy, sw, sh, sx, sy, sw, sh);
      } else if (!pixelateRegion(ctx, region, pixelBlockSize)) {
        ctx.fillStyle = FALLBACK_MASK_COLOR;
        ctx.fillRect(region.x, region.y, region.width, region.height);
      }
      blurred++;
    } finally {
      ctx.restore();
    }
  }

  return blurred;
}

/**
 * Checks whether a self-hosted asset exists before initializing WASM,
 * preventing noisy runtime aborts or stalls when assets aren't bundled.
 */
async function isAssetReachable(
  url: string,
  timeoutMs: number,
): Promise<boolean> {
  if (typeof fetch !== "function") return false;
  const controller =
    typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller
    ? setTimeout(() => controller.abort(), timeoutMs)
    : null;
  try {
    const response = await fetch(url, {
      method: "HEAD",
      signal: controller?.signal,
    });
    return response.ok;
  } catch {
    return false;
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

/**
 * Lazily loads `@mediapipe/tasks-vision` and creates an on-device face
 * detector configured for video frames.
 *
 * `@mediapipe/tasks-vision` is loaded strictly via dynamic `import()` so it
 * never ships in the initial page bundle. If WebAssembly, canvas, or local
 * model weights aren't available (e.g. jsdom, offline, unsupported browser),
 * this resolves cleanly to `null` instead of throwing.
 *
 * @param options - Optional local WASM/model paths and detection threshold.
 * @returns A ready `FaceBlurrer`, or `null` when unavailable.
 */
export async function createFaceBlurrer(
  options: CreateFaceBlurrerOptions = {},
): Promise<FaceBlurrer | null> {
  if (
    typeof WebAssembly === "undefined" ||
    (typeof OffscreenCanvas === "undefined" && typeof document === "undefined")
  ) {
    return null;
  }

  const wasmBasePath = options.wasmBasePath ?? DEFAULT_MEDIAPIPE_WASM_PATH;
  const modelAssetPath =
    options.modelAssetPath ?? DEFAULT_MEDIAPIPE_FACE_MODEL_PATH;
  const minDetectionConfidence =
    options.minDetectionConfidence ?? DEFAULT_MIN_CONFIDENCE;
  const timeoutMs =
    options.assetCheckTimeoutMs ?? DEFAULT_ASSET_CHECK_TIMEOUT_MS;

  const modelReady = await isAssetReachable(modelAssetPath, timeoutMs);
  if (!modelReady) return null;

  try {
    const { FaceDetector, FilesetResolver } =
      await import("@mediapipe/tasks-vision");
    const fileset = await FilesetResolver.forVisionTasks(wasmBasePath);
    const detector = await FaceDetector.createFromOptions(fileset, {
      baseOptions: { modelAssetPath },
      runningMode: "VIDEO",
      minDetectionConfidence,
    });

    // MediaPipe requires strictly increasing integer timestamps in VIDEO mode.
    let lastTimestampMs = -1;

    return {
      detectFrame(source, timestampMs) {
        const nextTimestamp = Math.max(
          lastTimestampMs + 1,
          Math.max(0, Math.round(timestampMs)),
        );
        lastTimestampMs = nextTimestamp;
        try {
          const result = detector.detectForVideo(source, nextTimestamp);
          return toFaceRegions(result.detections);
        } catch {
          return [];
        }
      },
      close() {
        try {
          detector.close();
        } catch {
          // Ignore cleanup errors on already-closed runtimes.
        }
      },
    };
  } catch {
    return null;
  }
}

/** Creates a reusable 2D work canvas for video frame face blurring. */
export function createWorkCanvas(
  width: number,
  height: number,
): {
  canvas: HTMLCanvasElement | OffscreenCanvas;
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
} | null {
  if (typeof OffscreenCanvas !== "undefined") {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (ctx) return { canvas, ctx };
  }
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (ctx) return { canvas, ctx };
  }
  return null;
}

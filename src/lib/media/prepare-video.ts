import {
  ALL_FORMATS,
  BlobSource,
  BufferTarget,
  Conversion,
  Input,
  Mp4OutputFormat,
  Output,
  type VideoSample,
} from "mediabunny";

import type { FaceBlurrer, FaceBlurSummary, FaceRegion } from "./blur-faces";
import { MAX_CLIP_SECONDS, MAX_VIDEO_BYTES } from "./video-limits";

const MAX_WIDTH = 720;
const DEFAULT_DETECT_INTERVAL_MS = 150;

export type PrepareVideoStage = "loading-blur" | "processing";

export interface PrepareVideoOptions {
  /** Where the kept part starts, in seconds. */
  start?: number;
  /** Called with 0–1 as the clip is re-encoded. */
  onProgress?: (fraction: number) => void;
  /** Called when preparation moves between setup and encoding phases. */
  onStage?: (stage: PrepareVideoStage) => void;
  /**
   * Whether to check frames for human faces and blur them on the phone
   * during re-encoding. Defaults to `true`; if the on-device detector
   * isn't available, preparation continues cleanly without crashing.
   */
  blurFaces?: boolean;
  /**
   * Optional injected face blurrer (useful for tests or custom runtimes).
   * Pass `null` to skip loading the default detector.
   */
  faceBlurrer?: FaceBlurrer | null;
  /**
   * Minimum gap in milliseconds between face-detector passes; intermediate
   * frames reuse the latest detected regions for speed on mid-range phones.
   * Defaults to 150 ms.
   */
  detectIntervalMs?: number;
  /** Reports whether faces were blurred, checked, or skipped cleanly. */
  onBlurSummary?: (summary: FaceBlurSummary) => void;
}

export type VideoProblem =
  "not-video" | "too-big" | "unreadable" | "unsupported";

export class VideoError extends Error {
  constructor(readonly problem: VideoProblem) {
    super(`Video can't be used: ${problem}`);
  }
}

function check(file: File) {
  if (!file.type.startsWith("video/")) throw new VideoError("not-video");
  if (file.size > MAX_VIDEO_BYTES) throw new VideoError("too-big");
}

/**
 * Reads how long a video is, so the owner can pick which part to keep.
 *
 * @param file - The video the owner picked.
 * @returns The length in seconds.
 * @throws VideoError when the file isn't a video, is too big, or can't be read.
 */
export async function readVideoDuration(file: File): Promise<number> {
  check(file);
  const input = new Input({
    source: new BlobSource(file),
    formats: ALL_FORMATS,
  });
  try {
    return await input.computeDuration();
  } catch {
    throw new VideoError("unreadable");
  } finally {
    input.dispose();
  }
}

/**
 * Prepares a clip in the browser before it's shown or uploaded. It keeps
 * at most 15 seconds from `start`, scales the video to at most 720 px
 * wide, checks frames for people's faces and blurs them on the phone
 * when supported, re-encodes the video, and writes a new MP4 without
 * any of the original metadata, so location and other hidden details
 * never leave the phone. Sound is kept when the browser can encode it.
 *
 * @param file - The video the owner picked.
 * @param options - Trim offset, progress/stage callbacks, and face-blur options.
 * @returns The cleaned MP4.
 * @throws VideoError when the file can't be read or this browser can't
 * encode video.
 */
export async function prepareVideo(
  file: File,
  options: PrepareVideoOptions = {},
): Promise<Blob> {
  check(file);
  const start = options.start ?? 0;
  const shouldBlur = options.blurFaces !== false;
  const detectIntervalMs = Math.max(
    0,
    options.detectIntervalMs ?? DEFAULT_DETECT_INTERVAL_MS,
  );

  let ownsBlurrer = false;
  let blurrer: FaceBlurrer | null = null;
  let blurHelpers: Pick<
    typeof import("./blur-faces"),
    "blurRegionsOnCanvas" | "createWorkCanvas"
  > | null = null;

  if (shouldBlur) {
    options.onStage?.("loading-blur");
    try {
      const mod = await import("./blur-faces");
      blurHelpers = {
        blurRegionsOnCanvas: mod.blurRegionsOnCanvas,
        createWorkCanvas: mod.createWorkCanvas,
      };
      if (options.faceBlurrer !== undefined) {
        blurrer = options.faceBlurrer;
      } else {
        blurrer = await mod.createFaceBlurrer();
        ownsBlurrer = blurrer !== null;
      }
    } catch {
      // Face blurring is best-effort privacy hardening: never block clip prep.
      blurrer = null;
    }
  }

  let framesWithFaces = 0;
  let regionsBlurred = 0;

  const input = new Input({
    source: new BlobSource(file),
    formats: ALL_FORMATS,
  });
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: "in-memory" }),
    target: new BufferTarget(),
  });

  try {
    let work: ReturnType<typeof import("./blur-faces").createWorkCanvas> = null;
    let lastDetectedMs = -Infinity;
    let cachedRegions: FaceRegion[] = [];

    const processFrame =
      blurrer && blurHelpers
        ? (sample: VideoSample): CanvasImageSource | VideoSample => {
            const width = Math.round(sample.displayWidth);
            const height = Math.round(sample.displayHeight);
            if (width <= 0 || height <= 0) return sample;

            try {
              if (
                !work ||
                work.canvas.width !== width ||
                work.canvas.height !== height
              ) {
                work = blurHelpers.createWorkCanvas(width, height);
              }
              if (!work) return sample;

              sample.draw(work.ctx, 0, 0, width, height);
              const timestampMs = Math.max(
                0,
                Math.round(sample.timestamp * 1000),
              );
              if (timestampMs - lastDetectedMs >= detectIntervalMs) {
                cachedRegions = blurrer.detectFrame(work.canvas, timestampMs);
                lastDetectedMs = timestampMs;
              }
              if (cachedRegions.length === 0) return sample;

              const count = blurHelpers.blurRegionsOnCanvas(
                work.ctx,
                work.canvas,
                width,
                height,
                cachedRegions,
              );
              if (count > 0) {
                framesWithFaces += 1;
                regionsBlurred += count;
                return work.canvas;
              }
              return sample;
            } catch {
              return sample;
            }
          }
        : undefined;

    options.onStage?.("processing");

    let conversion: Conversion;
    try {
      conversion = await Conversion.init({
        input,
        output,
        trim: { start, end: start + MAX_CLIP_SECONDS },
        video: (track) => ({
          width: Math.min(track.displayWidth, MAX_WIDTH),
          bitrate: 1_200_000,
          forceTranscode: true,
          ...(processFrame ? { process: processFrame } : {}),
        }),
        audio: { numberOfChannels: 1, bitrate: 64_000 },
        // By default the input's metadata tags are copied over, including
        // raw ones such as an iPhone's location. An empty set drops them all.
        tags: {},
        showWarnings: false,
      });
    } catch {
      throw new VideoError("unreadable");
    }

    // Sound may be dropped where the browser can't encode it; video can't.
    const keepsVideo = conversion.utilizedTracks.some((track) =>
      track.isVideoTrack(),
    );
    if (!conversion.isValid || !keepsVideo) {
      throw new VideoError("unsupported");
    }

    conversion.onProgress = (fraction) => options.onProgress?.(fraction);
    await conversion.execute();
    if (!output.target.buffer) throw new VideoError("unreadable");

    options.onBlurSummary?.({
      outcome: !blurrer
        ? "skipped"
        : regionsBlurred > 0
          ? "blurred"
          : "checked",
      framesWithFaces,
      regionsBlurred,
    });

    return new Blob([output.target.buffer], { type: "video/mp4" });
  } finally {
    if (ownsBlurrer) blurrer?.close();
    input.dispose();
  }
}

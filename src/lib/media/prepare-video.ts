import {
  ALL_FORMATS,
  BlobSource,
  BufferTarget,
  Conversion,
  Input,
  Mp4OutputFormat,
  Output,
} from "mediabunny";

/** Longest clip we keep. Gemini reads about one frame per second. */
export const MAX_CLIP_SECONDS = 15;
/** Phone videos can be large; the file is read in pieces, never all at once. */
export const MAX_VIDEO_BYTES = 500 * 1024 * 1024;
const MAX_WIDTH = 720;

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
 * wide, re-encodes it, and writes a new MP4 without any of the original
 * metadata, so the location and other hidden details never leave the
 * phone. Sound is kept when the browser can encode it.
 *
 * @param file - The video the owner picked.
 * @param options.start - Where the kept part starts, in seconds.
 * @param options.onProgress - Called with 0–1 as the clip is prepared.
 * @returns The cleaned MP4.
 * @throws VideoError when the file can't be read or this browser can't
 * encode video.
 */
export async function prepareVideo(
  file: File,
  options: { start?: number; onProgress?: (fraction: number) => void } = {},
): Promise<Blob> {
  check(file);
  const start = options.start ?? 0;
  const input = new Input({
    source: new BlobSource(file),
    formats: ALL_FORMATS,
  });
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: "in-memory" }),
    target: new BufferTarget(),
  });

  try {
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
    return new Blob([output.target.buffer], { type: "video/mp4" });
  } finally {
    input.dispose();
  }
}

import {
  BufferTarget,
  CanvasSource,
  getFirstEncodableVideoCodec,
  MovOutputFormat,
  Output,
} from "mediabunny";
import { describe, expect, it } from "vitest";

import { blurRegionsOnCanvas, type FaceBlurSummary } from "./blur-faces";
import { prepareVideo } from "./prepare-video";

// Runs in a real browser (pnpm test:browser): verifies real 2D canvas blur
// pixels and WebCodecs video re-encoding with an injected face detector.

async function makePatternClip(): Promise<File> {
  const canvas = new OffscreenCanvas(320, 240);
  const ctx = canvas.getContext("2d");
  const codec = await getFirstEncodableVideoCodec(
    ["avc", "vp9", "av1", "vp8"],
    { width: 320, height: 240 },
  );
  if (!ctx || !codec) throw new Error("This browser can't encode video");

  const output = new Output({
    format: new MovOutputFormat(),
    target: new BufferTarget(),
  });
  const source = new CanvasSource(canvas, { codec, bitrate: 500_000 });
  output.addVideoTrack(source, { frameRate: 10 });
  await output.start();
  for (let frame = 0; frame < 6; frame++) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 320, 240);
    // High-contrast target box representing a detected face region.
    ctx.fillStyle = "#000000";
    ctx.fillRect(100, 60, 60, 60);
    await source.add(frame / 10, 0.1);
  }
  await output.finalize();
  if (!output.target.buffer) throw new Error("No video was written");
  return new File([output.target.buffer], "pattern.mov", {
    type: "video/quicktime",
  });
}

describe("blurRegionsOnCanvas (browser)", () => {
  it("blurs pixels inside the face region while keeping outside pixels intact", () => {
    const canvas = new OffscreenCanvas(160, 120);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D context unavailable");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 160, 120);
    // Sharp vertical stripe inside the face box.
    ctx.fillStyle = "#000000";
    ctx.fillRect(60, 40, 20, 40);

    const beforeOutside = ctx.getImageData(10, 10, 1, 1).data[0];
    const blurred = blurRegionsOnCanvas(
      ctx,
      canvas,
      160,
      120,
      [{ x: 50, y: 30, width: 40, height: 60 }],
      { paddingRatio: 0, blurPx: 12 },
    );

    expect(blurred).toBe(1);
    // Boundary pixel at (60, 60) softens away from pure 0 due to blur.
    const edgePixel = ctx.getImageData(60, 60, 1, 1).data[0];
    expect(edgePixel).toBeGreaterThan(20);
    // Pixel well outside the blurred region stays untouched white.
    expect(ctx.getImageData(10, 10, 1, 1).data[0]).toBe(beforeOutside);
  });
});

describe("prepareVideo with face blurring (browser)", () => {
  it("blurs detected face regions during re-encoding and reports summary", async () => {
    const clip = await makePatternClip();
    let summary: FaceBlurSummary | null = null;

    const prepared = await prepareVideo(clip, {
      detectIntervalMs: 0,
      faceBlurrer: {
        detectFrame: () => [{ x: 100, y: 60, width: 60, height: 60 }],
        close: () => {},
      },
      onBlurSummary: (result) => {
        summary = result;
      },
    });

    expect(prepared.type).toBe("video/mp4");
    expect(prepared.size).toBeGreaterThan(0);
    expect(summary).not.toBeNull();
    expect(summary!.outcome).toBe("blurred");
    expect(summary!.regionsBlurred).toBeGreaterThan(0);
  });
});

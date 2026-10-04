import {
  ALL_FORMATS,
  BlobSource,
  BufferTarget,
  CanvasSource,
  Conversion,
  getFirstEncodableVideoCodec,
  Input,
  MovOutputFormat,
  Mp4OutputFormat,
  Output,
} from "mediabunny";
import { describe, expect, it } from "vitest";

import { prepareVideo } from "./prepare-video";

// Runs in a real browser (pnpm test:browser): it needs WebCodecs.

// iPhones store where a video was shot in a QuickTime "©xyz" atom like this.
const LOCATION = "+14.5995+120.9842/";
const COMMENT = "Shot at home in Quezon City";

/** A 1-second QuickTime video with a location atom and a comment, like a phone's. */
async function videoWithLocation(): Promise<File> {
  const canvas = new OffscreenCanvas(320, 240);
  const context = canvas.getContext("2d");
  const codec = await getFirstEncodableVideoCodec(
    ["avc", "vp9", "av1", "vp8"],
    {
      width: 320,
      height: 240,
    },
  );
  if (!context || !codec) throw new Error("This browser can't encode video");

  const output = new Output({
    format: new MovOutputFormat(),
    target: new BufferTarget(),
  });
  const source = new CanvasSource(canvas, { codec, bitrate: 500_000 });
  output.addVideoTrack(source, { frameRate: 10 });
  output.setMetadataTags({ raw: { "©xyz": LOCATION }, comment: COMMENT });
  await output.start();
  for (let frame = 0; frame < 10; frame++) {
    context.fillStyle = `hsl(${frame * 36} 80% 50%)`;
    context.fillRect(0, 0, 320, 240);
    await source.add(frame / 10, 0.1);
  }
  await output.finalize();
  if (!output.target.buffer) throw new Error("No video was written");
  return new File([output.target.buffer], "clip.mov", {
    type: "video/quicktime",
  });
}

async function contains(file: Blob, text: string): Promise<boolean> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  return new TextDecoder("latin1").decode(bytes).includes(text);
}

/** Converts with the library's defaults, as code that forgets the tags would. */
async function plainConversion(
  file: File,
  format: MovOutputFormat | Mp4OutputFormat,
): Promise<Blob> {
  const output = new Output({ format, target: new BufferTarget() });
  const conversion = await Conversion.init({
    input: new Input({ source: new BlobSource(file), formats: ALL_FORMATS }),
    output,
    showWarnings: false,
  });
  await conversion.execute();
  return new Blob([output.target.buffer ?? new ArrayBuffer(0)]);
}

describe("prepareVideo", () => {
  it("is needed: a plain conversion copies the metadata", async () => {
    const original = await videoWithLocation();
    expect(await contains(original, LOCATION)).toBe(true);

    // The location survives into QuickTime, the comment into MP4.
    const asMov = await plainConversion(original, new MovOutputFormat());
    const asMp4 = await plainConversion(original, new Mp4OutputFormat());
    expect(await contains(asMov, LOCATION)).toBe(true);
    expect(await contains(asMp4, COMMENT)).toBe(true);
  });

  it("drops the location and every other tag", async () => {
    const prepared = await prepareVideo(await videoWithLocation());
    expect(await contains(prepared, LOCATION)).toBe(false);
    expect(await contains(prepared, COMMENT)).toBe(false);
  });

  it("still produces a playable MP4 of the clip", async () => {
    const prepared = await prepareVideo(await videoWithLocation());
    const input = new Input({
      source: new BlobSource(prepared),
      formats: ALL_FORMATS,
    });

    expect(prepared.type).toBe("video/mp4");
    expect(await input.getPrimaryVideoTrack()).not.toBeNull();
    expect(await input.computeDuration()).toBeGreaterThan(0.5);
    input.dispose();
  });
});

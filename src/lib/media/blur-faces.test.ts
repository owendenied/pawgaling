import { afterEach, describe, expect, it, vi } from "vitest";

import {
  blurRegionsOnCanvas,
  createFaceBlurrer,
  expandAndClampRegion,
  toFaceRegions,
  type BlurCanvasContext,
} from "./blur-faces";

function makeFilterContext() {
  const calls: string[] = [];
  const drawCalls: number[][] = [];
  let currentFilter = "none";

  const ctx: BlurCanvasContext = {
    get filter() {
      return currentFilter;
    },
    set filter(value: string) {
      currentFilter = value;
      calls.push(`filter:${value}`);
    },
    fillStyle: "",
    save: vi.fn(() => calls.push("save")),
    restore: vi.fn(() => {
      currentFilter = "none";
      calls.push("restore");
    }),
    beginPath: vi.fn(() => calls.push("beginPath")),
    rect: vi.fn((x: number, y: number, w: number, h: number) =>
      calls.push(`rect:${x},${y},${w},${h}`),
    ),
    clip: vi.fn(() => calls.push("clip")),
    drawImage: vi.fn((...args: unknown[]) => {
      const nums = args.filter((v): v is number => typeof v === "number");
      drawCalls.push(nums);
      calls.push(`drawImage:${nums.join(",")}`);
    }) as BlurCanvasContext["drawImage"],
    fillRect: vi.fn(() => calls.push("fillRect")),
  };

  return { ctx, calls, drawCalls };
}

function makePixelContext(width: number, height: number) {
  const data = new Uint8ClampedArray(width * height * 4);
  // Paint a sharp black/white checkerboard so averaging visibly changes pixels.
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const v = (x + y) % 2 === 0 ? 0 : 255;
      data[idx] = v;
      data[idx + 1] = v;
      data[idx + 2] = v;
      data[idx + 3] = 255;
    }
  }

  let putCalls = 0;
  let lastPut: { dx: number; dy: number; data: Uint8ClampedArray } | null =
    null;

  const ctx: BlurCanvasContext = {
    // Deliberately omit `filter` so the pixelation fallback runs.
    fillStyle: "",
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    rect: vi.fn(),
    clip: vi.fn(),
    drawImage: vi.fn(),
    fillRect: vi.fn(),
    getImageData: vi.fn((sx: number, sy: number, sw: number, sh: number) => {
      const slice = new Uint8ClampedArray(sw * sh * 4);
      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          const srcIdx = ((sy + y) * width + (sx + x)) * 4;
          const dstIdx = (y * sw + x) * 4;
          slice[dstIdx] = data[srcIdx];
          slice[dstIdx + 1] = data[srcIdx + 1];
          slice[dstIdx + 2] = data[srcIdx + 2];
          slice[dstIdx + 3] = data[srcIdx + 3];
        }
      }
      return {
        data: slice,
        width: sw,
        height: sh,
        colorSpace: "srgb" as const,
      };
    }),
    putImageData: vi.fn((imageData: ImageData, dx: number, dy: number) => {
      putCalls++;
      lastPut = { dx, dy, data: new Uint8ClampedArray(imageData.data) };
    }),
  };

  return {
    ctx,
    getPutCalls: () => putCalls,
    getLastPut: () => lastPut,
  };
}

describe("expandAndClampRegion", () => {
  it("expands a face box by paddingRatio and clamps to frame bounds", () => {
    expect(
      expandAndClampRegion(
        { x: 100, y: 80, width: 100, height: 100 },
        640,
        480,
        0.2,
      ),
    ).toEqual({ x: 80, y: 60, width: 140, height: 140 });
  });

  it("clamps regions near frame edges without overflowing", () => {
    expect(
      expandAndClampRegion(
        { x: 5, y: 5, width: 60, height: 60 },
        100,
        100,
        0.25,
      ),
    ).toEqual({ x: 0, y: 0, width: 80, height: 80 });

    expect(
      expandAndClampRegion(
        { x: 70, y: 75, width: 40, height: 40 },
        100,
        100,
        0.2,
      ),
    ).toEqual({ x: 62, y: 67, width: 38, height: 33 });
  });

  it("returns null for degenerate or out-of-frame boxes", () => {
    expect(
      expandAndClampRegion({ x: 10, y: 10, width: 0, height: 20 }, 200, 200),
    ).toBeNull();
    expect(
      expandAndClampRegion({ x: 250, y: 250, width: 20, height: 20 }, 200, 200),
    ).toBeNull();
    expect(
      expandAndClampRegion(
        { x: Number.NaN, y: 0, width: 20, height: 20 },
        200,
        200,
      ),
    ).toBeNull();
  });
});

describe("toFaceRegions", () => {
  it("maps valid MediaPipe detections and skips malformed entries", () => {
    const regions = toFaceRegions([
      { boundingBox: { originX: 20, originY: 30, width: 50, height: 60 } },
      {},
      { boundingBox: { originX: 0, originY: 0, width: -10, height: 20 } },
      { boundingBox: { originX: 120, originY: 140, width: 40, height: 45 } },
    ]);

    expect(regions).toEqual([
      { x: 20, y: 30, width: 50, height: 60 },
      { x: 120, y: 140, width: 40, height: 45 },
    ]);
  });
});

describe("blurRegionsOnCanvas", () => {
  const fakeSource = {} as CanvasImageSource;

  it("returns 0 and touches nothing when there are no face regions", () => {
    const { ctx, calls } = makeFilterContext();
    expect(blurRegionsOnCanvas(ctx, fakeSource, 640, 480, [])).toBe(0);
    expect(calls).toEqual([]);
  });

  it("clips and draws each padded region with CSS blur when supported", () => {
    const { ctx, calls, drawCalls } = makeFilterContext();
    const count = blurRegionsOnCanvas(
      ctx,
      fakeSource,
      640,
      480,
      [
        { x: 100, y: 100, width: 100, height: 100 },
        { x: 400, y: 50, width: 80, height: 80 },
      ],
      { paddingRatio: 0.2, blurPx: 16 },
    );

    expect(count).toBe(2);
    expect(calls).toContain("rect:80,80,140,140");
    expect(calls).toContain("filter:blur(16px)");
    expect(drawCalls).toHaveLength(2);
    // First region samples 16px beyond the clipped 80..220 box -> 64..236 (172px).
    expect(drawCalls[0]).toEqual([64, 64, 172, 172, 64, 64, 172, 172]);
    expect(ctx.restore).toHaveBeenCalledTimes(2);
  });

  it("falls back to block pixelation when ctx.filter is unavailable", () => {
    const { ctx, getPutCalls, getLastPut } = makePixelContext(80, 80);
    const count = blurRegionsOnCanvas(
      ctx,
      fakeSource,
      80,
      80,
      [{ x: 20, y: 20, width: 20, height: 20 }],
      { paddingRatio: 0, pixelBlockSize: 8 },
    );

    expect(count).toBe(1);
    expect(getPutCalls()).toBe(1);
    const put = getLastPut();
    expect(put).not.toBeNull();
    // Alternating 0 and 255 pixels average out to ~128 across every block.
    expect(put!.data[0]).toBeGreaterThan(100);
    expect(put!.data[0]).toBeLessThan(155);
    expect(put!.data[3]).toBe(255);
  });

  it("falls back to an opaque mask when neither filter nor getImageData is available", () => {
    const ctx: BlurCanvasContext = {
      fillStyle: "",
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      rect: vi.fn(),
      clip: vi.fn(),
      drawImage: vi.fn(),
      fillRect: vi.fn(),
    };

    const count = blurRegionsOnCanvas(
      ctx,
      fakeSource,
      320,
      240,
      [{ x: 40, y: 30, width: 60, height: 60 }],
      { paddingRatio: 0 },
    );

    expect(count).toBe(1);
    expect(ctx.fillRect).toHaveBeenCalledWith(40, 30, 60, 60);
    expect(ctx.restore).toHaveBeenCalledTimes(1);
  });
});

describe("createFaceBlurrer", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("degrades cleanly to null when model weights are missing or offline", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(null, { status: 404 }),
    );
    const blurrer = await createFaceBlurrer({
      modelAssetPath: "/mediapipe/missing.tflite",
    });
    expect(blurrer).toBeNull();
  });

  it("degrades cleanly to null when fetch rejects (offline)", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
    const blurrer = await createFaceBlurrer();
    expect(blurrer).toBeNull();
  });
});

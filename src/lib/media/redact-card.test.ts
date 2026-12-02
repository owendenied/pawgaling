import { afterEach, describe, expect, it, vi } from "vitest";

import {
  applyRedactionBoxes,
  createHeaderCoverBox,
  detectCardPii,
  detectPiiBoxesFromWords,
  paintRedactionBoxesOnCanvas,
  type OcrWord,
  type RedactionBox,
  type RedactionCanvasContext,
} from "./redact-card";

/** Builds a horizontal line of OCR words spaced cleanly from left to right. */
function makeLine(
  y: number,
  tokens: string[],
  startX = 40,
  stepX = 90,
  height = 24,
): OcrWord[] {
  return tokens.map((text, index) => {
    const x0 = startX + index * stepX;
    return {
      text,
      bbox: {
        x0,
        y0: y,
        x1: x0 + Math.max(30, text.length * 9),
        y1: y + height,
      },
    };
  });
}

describe("detectPiiBoxesFromWords", () => {
  it("detects owner names, addresses, Philippine phones, and emails while preserving vaccine rows", () => {
    const words: OcrWord[] = [
      ...makeLine(40, ["Owner:", "Maria", "Santos"]),
      ...makeLine(80, [
        "Address:",
        "123",
        "Katipunan",
        "Ave.,",
        "Quezon",
        "City",
      ]),
      ...makeLine(120, ["Mobile:", "+63", "917", "123", "4567"]),
      ...makeLine(160, ["Email:", "maria.santos@gmail.com"]),
      ...makeLine(220, ["Pet", "Name:", "Bantay"]),
      ...makeLine(260, [
        "5-in-1",
        "(DHPPiL)",
        "2026-01-15",
        "Next:",
        "2027-01-15",
      ]),
      ...makeLine(300, ["Anti-Rabies", "03/12/2026", "Booster"]),
    ];

    const boxes = detectPiiBoxesFromWords(words, 1000, 600);
    const kinds = boxes.map((box) => box.kind);

    expect(kinds).toContain("name");
    expect(kinds).toContain("address");
    expect(kinds).toContain("phone");
    expect(kinds).toContain("email");
    expect(boxes.every((box) => box.enabled)).toBe(true);

    // Every suggested box stays above the pet name and vaccine table rows (y < 215).
    for (const box of boxes) {
      expect(box.y + box.height).toBeLessThan(215);
    }
  });

  it("handles two-column headers without spilling into adjacent labels", () => {
    const words: OcrWord[] = [
      ...makeLine(40, ["Owner:", "Juan", "Cruz", "Date:", "2026-04-10"]),
    ];

    const boxes = detectPiiBoxesFromWords(words, 1000, 400);
    expect(boxes).toHaveLength(1);
    expect(boxes[0].kind).toBe("name");
    // Stops before the "Date:" column (startX=40 + 3*90 = 310).
    expect(boxes[0].x + boxes[0].width).toBeLessThan(310);
  });

  it("detects unlabeled Philippine barangay/street addresses", () => {
    const words: OcrWord[] = [
      ...makeLine(100, [
        "Blk",
        "4",
        "Lot",
        "12,",
        "Brgy.",
        "Poblacion,",
        "Makati",
      ]),
    ];

    const boxes = detectPiiBoxesFromWords(words, 1000, 400);
    expect(boxes).toHaveLength(1);
    expect(boxes[0].kind).toBe("address");
  });

  it("detects Philippine landline and compact mobile formats", () => {
    const words: OcrWord[] = [
      ...makeLine(50, ["09171234567"]),
      ...makeLine(100, ["(02)", "8123-4567"]),
    ];

    const boxes = detectPiiBoxesFromWords(words, 800, 400);
    expect(boxes).toHaveLength(2);
    expect(boxes.every((box) => box.kind === "phone")).toBe(true);
  });

  it("never flags vaccine dates or combo codes as phone numbers", () => {
    const words: OcrWord[] = [
      ...makeLine(60, ["5-in-1", "2026-08-02"]),
      ...makeLine(100, ["Deworming", "02/08/2026", "02/11/2026"]),
      ...makeLine(140, ["Anti-Rabies", "15-10-2026"]),
    ];

    expect(detectPiiBoxesFromWords(words, 800, 400)).toEqual([]);
  });

  it("clamps padded boxes cleanly inside image bounds and ignores invalid boxes", () => {
    const words: OcrWord[] = [
      { text: "ana@test.ph", bbox: { x0: 1, y0: 2, x1: 98, y1: 22 } },
      { text: "bad@test.ph", bbox: { x0: 50, y0: 10, x1: 40, y1: 20 } },
    ];

    const boxes = detectPiiBoxesFromWords(words, 100, 30);
    expect(boxes).toHaveLength(1);
    expect(boxes[0].x).toBe(0);
    expect(boxes[0].y).toBe(0);
    expect(boxes[0].x + boxes[0].width).toBeLessThanOrEqual(100);
    expect(boxes[0].y + boxes[0].height).toBeLessThanOrEqual(30);
  });
});

describe("paintRedactionBoxesOnCanvas", () => {
  it("paints only enabled boxes in solid black and clamps to canvas bounds", () => {
    const filled: Array<[number, number, number, number]> = [];
    const ctx: RedactionCanvasContext = {
      fillStyle: "",
      save: vi.fn(),
      restore: vi.fn(),
      fillRect: vi.fn((x: number, y: number, w: number, h: number) => {
        filled.push([x, y, w, h]);
      }),
    };

    const boxes: RedactionBox[] = [
      {
        id: "pii-0",
        x: 10,
        y: 20,
        width: 100,
        height: 30,
        kind: "name",
        label: "Owner name",
        enabled: true,
      },
      {
        id: "pii-1",
        x: 10,
        y: 60,
        width: 100,
        height: 30,
        kind: "phone",
        label: "Phone number",
        enabled: false,
      },
      {
        id: "pii-2",
        x: -10,
        y: 180,
        width: 250,
        height: 50,
        kind: "address",
        label: "Address",
        enabled: true,
      },
    ];

    const count = paintRedactionBoxesOnCanvas(ctx, 200, 200, boxes);
    expect(count).toBe(2);
    expect(ctx.fillStyle).toBe("#000000");
    expect(filled).toEqual([
      [10, 20, 100, 30],
      [0, 180, 200, 20],
    ]);
    expect(ctx.restore).toHaveBeenCalledTimes(1);
  });
});

describe("applyRedactionBoxes", () => {
  it("returns the original blob unchanged when all boxes are toggled off", async () => {
    const source = new Blob(["card-bytes"], { type: "image/jpeg" });
    const result = await applyRedactionBoxes(source, [
      {
        id: "pii-0",
        x: 10,
        y: 10,
        width: 50,
        height: 20,
        kind: "name",
        label: "Owner name",
        enabled: false,
      },
    ]);
    expect(result).toBe(source);
  });

  it("creates a valid manual header cover box", () => {
    const box = createHeaderCoverBox(1000, 500);
    expect(box.kind).toBe("manual");
    expect(box.enabled).toBe(true);
    expect(box.x).toBe(40);
    expect(box.width).toBe(920);
    expect(box.height).toBe(110);
  });
});

describe("detectCardPii", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("runs detection cleanly with an injected OCR runner", async () => {
    const blob = new Blob(["fake-image"], { type: "image/jpeg" });
    const result = await detectCardPii(blob, {
      ocrRunner: async () => ({
        width: 800,
        height: 600,
        words: [
          ...makeLine(40, ["Owner:", "Liza", "Reyes"]),
          ...makeLine(90, ["0917-555-0199"]),
        ],
      }),
    });

    expect(result.status).toBe("detected");
    expect(result.boxes).toHaveLength(2);
    expect(result.imageWidth).toBe(800);
    expect(result.imageHeight).toBe(600);
  });

  it("returns status 'none' when OCR succeeds with no personal details", async () => {
    const blob = new Blob(["fake-image"], { type: "image/jpeg" });
    const result = await detectCardPii(blob, {
      ocrRunner: async () => ({
        width: 800,
        height: 600,
        words: [...makeLine(120, ["Anti-Rabies", "2026-05-01"])],
      }),
    });

    expect(result.status).toBe("none");
    expect(result.boxes).toEqual([]);
  });

  it("degrades cleanly to 'unavailable' in jsdom / when OCR assets are absent", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(null, { status: 404 }),
    );
    const blob = new Blob(["fake-image"], { type: "image/jpeg" });
    const result = await detectCardPii(blob);

    expect(result.status).toBe("unavailable");
    expect(result.boxes).toEqual([]);
  });

  it("degrades cleanly to 'unavailable' when an injected OCR runner throws", async () => {
    const blob = new Blob(["fake-image"], { type: "image/jpeg" });
    const result = await detectCardPii(blob, {
      ocrRunner: async () => {
        throw new Error("OCR worker crashed");
      },
    });

    expect(result.status).toBe("unavailable");
    expect(result.boxes).toEqual([]);
  });
});

// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { inflateSync } from "node:zlib";

import { describe, expect, it } from "vitest";

import { createMockData, MOCK_IDS } from "@/lib/mock";
import { DISCLAIMER_EN, DISCLAIMER_FIL } from "@/lib/safety/disclaimers";
import { URGENCY_LABELS } from "@/lib/types/urgency";

import { buildVetSummary } from "./build";
import { PDF_COLORS, renderSummaryPdf, summaryPdfName } from "./pdf";

const NOW = new Date("2026-10-30T10:00:00+08:00");
const data = createMockData(NOW);
const bantay = data.pets.find((pet) => pet.id === MOCK_IDS.pets.bantay)!;
const summary = buildVetSummary(
  {
    pet: bantay,
    checks: data.checks.filter((check) => check.petId === bantay.id),
    recovery: data,
    records: data.healthRecords.filter((r) => r.petId === bantay.id),
    written: null,
  },
  NOW,
);

const A4_HEIGHT = 841.89;

/**
 * Each page's drawing instructions and the text they draw. react-pdf
 * writes one compressed content stream per page, with Helvetica's text
 * as hex strings, so this inflates each stream and decodes its strings.
 */
function pages(pdf: Buffer): { content: string; text: string }[] {
  const raw = pdf.toString("latin1");
  const found: { content: string; text: string }[] = [];
  for (const [, body] of raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    let content: string;
    try {
      content = inflateSync(Buffer.from(body!, "latin1")).toString("latin1");
    } catch {
      continue;
    }
    const text = [...content.matchAll(/<([0-9a-f]+)>/gi)]
      .map(([, hex]) => Buffer.from(hex!, "hex").toString("latin1"))
      .join("");
    if (text) found.push({ content, text });
  }
  return found;
}

/**
 * How far down the page a phrase is placed: the last move of a box on
 * the page's left margin (42 points) before the phrase is drawn. A
 * misplaced footer is still written to the file, just off the page.
 */
function topOf(content: string, phrase: string): number | null {
  let text = "";
  for (const match of content.matchAll(/<([0-9a-f]+)>/gi)) {
    text += Buffer.from(match[1]!, "hex").toString("latin1");
    if (!text.includes(phrase)) continue;
    const moves = [
      ...content.slice(0, match.index).matchAll(/1 0 0 1 42 (-?[\d.]+) cm/g),
    ];
    const last = moves.at(-1)?.[1];
    return last === undefined ? null : Number(last);
  }
  return null;
}

describe("renderSummaryPdf", () => {
  it("makes a PDF of the summary", async () => {
    const pdf = await renderSummaryPdf(summary);
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(2000);
  });

  it("prints both disclaimers and the page number on every page", async () => {
    // Enough checks to run onto several pages.
    const long = { ...summary, checks: [...summary.checks, ...summary.checks] };
    const found = pages(await renderSummaryPdf(long));

    expect(found.length).toBeGreaterThan(1);
    found.forEach(({ content, text }, index) => {
      expect(text).toContain(DISCLAIMER_EN);
      expect(text).toContain(DISCLAIMER_FIL);
      expect(text).toContain(`Page ${index + 1} of ${found.length}`);
      // On the page, in its lower part.
      const top = topOf(content, DISCLAIMER_EN.slice(0, 20));
      expect(top).toBeGreaterThan(A4_HEIGHT / 2);
      expect(top).toBeLessThan(A4_HEIGHT);
    });
  });

  it("shows urgency in words, not by colour alone", async () => {
    // The sample's chocolate check matched a red flag.
    const text = pages(await renderSummaryPdf(summary))
      .map((page) => page.text)
      .join("");
    expect(text).toContain(URGENCY_LABELS.go_now);
  });
});

describe("PDF_COLORS", () => {
  const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");

  it.each(Object.entries(PDF_COLORS))(
    "%s matches its token in globals.css",
    (name, hex) => {
      const token = new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6});`, "i");
      expect(css.match(token)?.[1]?.toLowerCase()).toBe(hex);
    },
  );
});

describe("summaryPdfName", () => {
  it("names the file after the pet and the day, in plain letters", () => {
    expect(summaryPdfName(summary)).toBe("Bantay-vet-summary-2026-10-30.pdf");
    expect(
      summaryPdfName({
        ...summary,
        pet: { ...summary.pet, name: "Niño Boy!" },
      }),
    ).toBe("Ni-o-Boy-vet-summary-2026-10-30.pdf");
  });
});

/** Category of personal information detected or covered on a vaccine card. */
export type PiiKind = "name" | "address" | "phone" | "email" | "manual";

/** Single recognized OCR word with pixel coordinates from the source image. */
export interface OcrWord {
  text: string;
  bbox: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  };
  confidence?: number;
}

/** A suggested or manual blackout box over a vaccine card photo. */
export interface RedactionBox {
  id: string;
  /** Bounding box in source image pixels (origin top-left). */
  x: number;
  y: number;
  width: number;
  height: number;
  kind: PiiKind;
  /** Plain-language label shown in accessible controls, e.g. "Phone number". */
  label: string;
  /** True when this area will be blacked out before upload. */
  enabled: boolean;
}

/** Outcome of checking a card photo for personal details on the phone. */
export interface CardPiiDetectionResult {
  status: "detected" | "none" | "unavailable";
  boxes: RedactionBox[];
  imageWidth: number;
  imageHeight: number;
}

/** Options for on-device vaccine card PII detection. */
export interface DetectCardPiiOptions {
  /** Self-hosted directory holding `eng.traineddata.gz`. Defaults to `"/ocr"`. */
  langPath?: string;
  /** Optional self-hosted Tesseract worker script path. */
  workerPath?: string;
  /** Optional self-hosted Tesseract WASM core path. */
  corePath?: string;
  /** Timeout in ms when checking if local OCR language data is hosted. */
  assetCheckTimeoutMs?: number;
  /**
   * Injectable OCR runner for deterministic tests without loading WASM.
   * When omitted, `detectCardPii` lazily loads `tesseract.js` via dynamic `import()`.
   */
  ocrRunner?: (
    image: Blob,
  ) => Promise<{ words: OcrWord[]; width: number; height: number }>;
}

/** Minimal 2D canvas context needed to paint solid blackout rectangles. */
export type RedactionCanvasContext = Pick<
  CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  "fillRect" | "save" | "restore"
> & {
  fillStyle: string | CanvasGradient | CanvasPattern;
};

/** Default self-hosted folder for offline OCR language data (no outside fetch). */
export const DEFAULT_OCR_LANG_PATH = "/ocr";

const DEFAULT_ASSET_CHECK_TIMEOUT_MS = 2500;
const BLACKOUT_FILL = "#000000";

const KIND_LABELS: Record<PiiKind, string> = {
  name: "Owner name",
  address: "Address",
  phone: "Phone number",
  email: "Email address",
  manual: "Covered area",
};

const EMAIL_PATTERN = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

// Rejects common date formats (YYYY-MM-DD, DD/MM/YYYY, MM/DD/YY) so vaccine
// dates are never mistaken for phone numbers.
const DATE_PATTERN =
  /^(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})$/;

// Rejects vaccine combo codes like "5-in-1", "6-in-1", "4-in-1".
const VACCINE_COMBO_PATTERN = /^\d+-in-\d+$/i;

// Philippine mobile (+63 9XX XXX XXXX, 09XX-XXX-XXXX) and landline ((02) 8XXX-XXXX)
// shapes. Requires at least 7 digits total and never matches dates.
const PHONE_CLEAN_PATTERN =
  /^(?:\+?63[\s.-]?9\d{2}[\s.-]?\d{3}[\s.-]?\d{4}|09\d{2}[\s.-]?\d{3}[\s.-]?\d{4}|\(?0\d{1,3}\)?[\s.-]?\d{3,4}[\s.-]?\d{4}|\d{3,4}[-.\s]\d{4})$/;

// Medical/vaccine terms that indicate a vaccine record line rather than an address.
const VACCINE_LINE_PATTERN =
  /\b(?:rabies|anti-rabies|deworm(?:ing)?|dhpp(?:il)?|fvrcp|parvo|distemper|bordetella|nobivac|vanguard|defensor|drontal|heartgard|nexgard|bravecto|booster|5-in-1|6-in-1|4-in-1|8-in-1)\b/i;

const ADDRESS_STRONG_CUES =
  /\b(?:brgy\.?|barangay|subd\.?|subdivision|purok|sitio|village|condo(?:minium)?)\b/i;

const ADDRESS_CUES =
  /\b(?:st\.?|street|ave\.?|avenue|rd\.?|road|blvd\.?|boulevard|dr\.?|drive|ext\.?|extension|blk\.?|block|lot|phase|unit|bldg\.?|building|floor|flr\.?|city|quezon|makati|taguig|pasig|manila|mandaluyong|paranaque|para[ñn]aque|las\s+pi[ñn]as|muntinlupa|caloocan|marikina|pasay|san\s+juan|cebu|davao|cavite|laguna|bulacan|rizal|pampanga|iloilo|baguio|metro\s+manila|ncr)\b/gi;

const NON_OWNER_NAME_PREFIXES = new Set([
  "pet",
  "pets",
  "pet's",
  "patient",
  "patient's",
  "animal",
  "dog",
  "cat",
  "vaccine",
  "product",
  "brand",
  "clinic",
  "hospital",
  "vet",
  "veterinarian",
  "doctor",
  "dr",
]);

interface NormalizedWord {
  raw: OcrWord;
  clean: string;
  lower: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  midY: number;
  height: number;
}

interface RawSpan {
  kind: PiiKind;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function cleanToken(text: string): string {
  return text.trim().replace(/^[,.;:()[\]{}"']+|[.,;:()[\]{}"']+$/g, "");
}

function normalizeWords(words: readonly OcrWord[]): NormalizedWord[] {
  const result: NormalizedWord[] = [];
  for (const word of words) {
    const text = word.text.trim();
    if (!text) continue;
    const { x0, y0, x1, y1 } = word.bbox;
    if (
      !Number.isFinite(x0) ||
      !Number.isFinite(y0) ||
      !Number.isFinite(x1) ||
      !Number.isFinite(y1) ||
      x1 <= x0 ||
      y1 <= y0
    ) {
      continue;
    }
    const clean = cleanToken(text);
    result.push({
      raw: word,
      clean,
      lower: clean.toLowerCase(),
      x0,
      y0,
      x1,
      y1,
      midY: (y0 + y1) / 2,
      height: y1 - y0,
    });
  }
  return result;
}

/** Groups OCR words into horizontal visual lines sorted top-to-bottom, left-to-right. */
function groupIntoLines(words: NormalizedWord[]): NormalizedWord[][] {
  if (words.length === 0) return [];
  const sorted = [...words].sort((a, b) => a.midY - b.midY || a.x0 - b.x0);
  const lines: NormalizedWord[][] = [];

  for (const word of sorted) {
    let targetLine: NormalizedWord[] | null = null;
    for (const line of lines) {
      const avgMidY =
        line.reduce((sum, item) => sum + item.midY, 0) / line.length;
      const avgHeight =
        line.reduce((sum, item) => sum + item.height, 0) / line.length;
      const tolerance = Math.max(avgHeight, word.height) * 0.65;
      if (Math.abs(word.midY - avgMidY) <= tolerance) {
        targetLine = line;
        break;
      }
    }
    if (targetLine) {
      targetLine.push(word);
    } else {
      lines.push([word]);
    }
  }

  for (const line of lines) {
    line.sort((a, b) => a.x0 - b.x0);
  }
  lines.sort(
    (a, b) => Math.min(...a.map((w) => w.y0)) - Math.min(...b.map((w) => w.y0)),
  );
  return lines;
}

/** Identifies whether a word sequence starts a new field label on the same line. */
function isFieldLabelStart(line: NormalizedWord[], index: number): boolean {
  const token = line[index];
  const rawTrim = token.raw.text.trim();
  const lower = token.lower;
  const next = line[index + 1]?.lower ?? "";

  if (rawTrim.endsWith(":")) {
    return /^(?:owner|owner's|client|name|address|addr|phone|tel|mobile|contact|cell|cp|email|e-mail|date|pet|species|breed|sex|age|weight|color|clinic|vet|doctor|lot|batch|due)$/i.test(
      lower,
    );
  }

  if (
    (lower === "owner" ||
      lower === "owner's" ||
      lower === "client" ||
      lower === "pet" ||
      lower === "home" ||
      lower === "contact") &&
    (next === "name" ||
      next === "address" ||
      next === "no" ||
      next === "number")
  ) {
    return true;
  }

  return false;
}

/** Checks if a line token sequence represents an owner-name field label. Returns index of first value word, or -1. */
function matchOwnerLabelEnd(line: NormalizedWord[], index: number): number {
  const w0 = line[index].lower;
  const w1 = line[index + 1]?.lower ?? "";
  const w2 = line[index + 2]?.lower ?? "";
  const prev = index > 0 ? line[index - 1].lower : "";

  if (
    w0 === "owner" ||
    w0 === "owner's" ||
    w0 === "owners" ||
    w0 === "client" ||
    w0 === "client's" ||
    w0 === "guardian" ||
    w0 === "caretaker" ||
    w0 === "pangalan"
  ) {
    if (w1 === "name" || w1 === "full") {
      return w2 === "name" ? index + 3 : index + 2;
    }
    return index + 1;
  }

  if (w0 === "pet" && (w1 === "owner" || w1 === "owner's" || w1 === "parent")) {
    return w2 === "name" ? index + 3 : index + 2;
  }

  if (w0 === "name" && w1 === "of" && (w2 === "owner" || w2 === "client")) {
    return index + 3;
  }

  // Standalone "Name:" at start of line, not preceded by Pet/Vaccine/Clinic/Vet.
  if (
    w0 === "name" &&
    line[index].raw.text.trim().endsWith(":") &&
    !NON_OWNER_NAME_PREFIXES.has(prev)
  ) {
    return index + 1;
  }

  return -1;
}

/** Checks if a line token sequence represents an address field label. Returns index of first value word, or -1. */
function matchAddressLabelEnd(line: NormalizedWord[], index: number): number {
  const w0 = line[index].lower;
  const w1 = line[index + 1]?.lower ?? "";

  if (
    w0 === "address" ||
    w0 === "addr" ||
    w0 === "residence" ||
    w0 === "tirahan"
  ) {
    return index + 1;
  }
  if (
    (w0 === "home" || w0 === "owner" || w0 === "owner's" || w0 === "client") &&
    (w1 === "address" || w1 === "addr")
  ) {
    return index + 2;
  }
  return -1;
}

/** Checks if a line token sequence represents a phone field label. Returns index of first value word, or -1. */
function matchPhoneLabelEnd(line: NormalizedWord[], index: number): number {
  const w0 = line[index].lower;
  const w1 = line[index + 1]?.lower ?? "";

  if (
    w0 === "phone" ||
    w0 === "tel" ||
    w0 === "telephone" ||
    w0 === "mobile" ||
    w0 === "cell" ||
    w0 === "cellphone" ||
    w0 === "cp" ||
    w0 === "cp#" ||
    w0 === "contact"
  ) {
    if (w1 === "no" || w1 === "no." || w1 === "number" || w1 === "#") {
      return index + 2;
    }
    return index + 1;
  }
  return -1;
}

function collectUntilNextLabel(
  line: NormalizedWord[],
  startIndex: number,
): NormalizedWord[] {
  const valueWords: NormalizedWord[] = [];
  for (let i = startIndex; i < line.length; i++) {
    if (i > startIndex && isFieldLabelStart(line, i)) break;
    // Skip a lone separator token like ":" or "-" right after the label.
    if (valueWords.length === 0 && /^[:\-–—]$/.test(line[i].raw.text.trim())) {
      continue;
    }
    valueWords.push(line[i]);
  }
  return valueWords;
}

function spanFromWords(kind: PiiKind, words: NormalizedWord[]): RawSpan {
  return {
    kind,
    x0: Math.min(...words.map((w) => w.x0)),
    y0: Math.min(...words.map((w) => w.y0)),
    x1: Math.max(...words.map((w) => w.x1)),
    y1: Math.max(...words.map((w) => w.y1)),
  };
}

function isPhoneCandidate(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (DATE_PATTERN.test(trimmed) || VACCINE_COMBO_PATTERN.test(trimmed)) {
    return false;
  }
  // Reject strings containing letters (except leading/trailing punctuation).
  if (/[a-z]/i.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 13) return false;
  return PHONE_CLEAN_PATTERN.test(trimmed);
}

function looksLikeAddressLine(line: NormalizedWord[]): boolean {
  if (line.length < 2) return false;
  const text = line.map((w) => w.raw.text).join(" ");
  if (VACCINE_LINE_PATTERN.test(text)) return false;

  if (ADDRESS_STRONG_CUES.test(text)) return true;

  const cueMatches = text.match(ADDRESS_CUES);
  const cueCount = cueMatches ? cueMatches.length : 0;
  const hasStreetOrZip =
    /\b\d{1,4}[A-Z]?\b/.test(text) || /\b\d{4}\b/.test(text);

  return cueCount >= 2 || (cueCount >= 1 && hasStreetOrZip && line.length >= 3);
}

function clampAndPadSpan(
  span: RawSpan,
  imageWidth: number,
  imageHeight: number,
): {
  x: number;
  y: number;
  width: number;
  height: number;
  kind: PiiKind;
} | null {
  const spanHeight = span.y1 - span.y0;
  const pad = Math.max(4, Math.round(spanHeight * 0.15));

  const left = Math.max(0, Math.floor(span.x0 - pad));
  const top = Math.max(0, Math.floor(span.y0 - pad));
  const right =
    imageWidth > 0
      ? Math.min(imageWidth, Math.ceil(span.x1 + pad))
      : Math.ceil(span.x1 + pad);
  const bottom =
    imageHeight > 0
      ? Math.min(imageHeight, Math.ceil(span.y1 + pad))
      : Math.ceil(span.y1 + pad);

  const width = right - left;
  const height = bottom - top;
  if (width <= 0 || height <= 0) return null;

  return { x: left, y: top, width, height, kind: span.kind };
}

function boxesOverlapOrTouchSameLine(
  a: { x: number; y: number; width: number; height: number; kind: PiiKind },
  b: { x: number; y: number; width: number; height: number; kind: PiiKind },
): boolean {
  if (a.kind !== b.kind) return false;
  const verticalOverlap =
    Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  const minHeight = Math.min(a.height, b.height);
  if (verticalOverlap < minHeight * 0.4) return false;

  const horizontalGap =
    Math.max(a.x, b.x) - Math.min(a.x + a.width, b.x + b.width);
  return horizontalGap <= Math.max(12, minHeight * 0.8);
}

/**
 * Pure heuristic detector that turns OCR word bounding boxes from a vaccine
 * or deworming card into suggested blackout rectangles over owner names,
 * addresses, phone numbers, and email addresses.
 *
 * Avoids redacting vaccine names, combo codes (e.g. "5-in-1"), and dates so
 * the card remains readable for record scanning.
 *
 * @param words - Recognized OCR words with pixel bounding boxes.
 * @param imageWidth - Width of the source card image in pixels.
 * @param imageHeight - Height of the source card image in pixels.
 * @returns Deterministic list of suggested `RedactionBox` entries.
 */
export function detectPiiBoxesFromWords(
  words: readonly OcrWord[],
  imageWidth: number,
  imageHeight: number,
): RedactionBox[] {
  const normalized = normalizeWords(words);
  if (normalized.length === 0) return [];

  const lines = groupIntoLines(normalized);
  const spans: RawSpan[] = [];

  for (const line of lines) {
    // 1. Emails (token-level, anywhere on the line).
    for (const word of line) {
      if (EMAIL_PATTERN.test(word.clean)) {
        spans.push(spanFromWords("email", [word]));
      }
    }

    // 2. Phone numbers (single-word or multi-word spans like "+63 917 123 4567").
    const phoneClaimed = new Set<number>();
    for (let i = 0; i < line.length; i++) {
      if (phoneClaimed.has(i)) continue;
      // Try longest contiguous window first (up to 4 tokens).
      const maxWindow = Math.min(4, line.length - i);
      for (let len = maxWindow; len >= 1; len--) {
        const slice = line.slice(i, i + len);
        const joined = slice.map((w) => w.raw.text.trim()).join(" ");
        if (isPhoneCandidate(joined)) {
          spans.push(spanFromWords("phone", slice));
          for (let k = i; k < i + len; k++) phoneClaimed.add(k);
          break;
        }
      }
    }

    // 3. Label-triggered owner names, addresses, and phones.
    let addressMatchedOnLine = false;
    for (let i = 0; i < line.length; i++) {
      const ownerStart = matchOwnerLabelEnd(line, i);
      if (ownerStart !== -1) {
        const valueWords = collectUntilNextLabel(line, ownerStart);
        if (valueWords.length > 0) {
          spans.push(spanFromWords("name", valueWords));
        }
        continue;
      }

      const addressStart = matchAddressLabelEnd(line, i);
      if (addressStart !== -1) {
        const valueWords = collectUntilNextLabel(line, addressStart);
        if (valueWords.length > 0) {
          spans.push(spanFromWords("address", valueWords));
          addressMatchedOnLine = true;
        }
        continue;
      }

      const phoneStart = matchPhoneLabelEnd(line, i);
      if (phoneStart !== -1) {
        const valueWords = collectUntilNextLabel(line, phoneStart).filter((w) =>
          /\d/.test(w.raw.text),
        );
        if (valueWords.length > 0) {
          const joined = valueWords.map((w) => w.raw.text).join(" ");
          if (!DATE_PATTERN.test(joined.trim())) {
            spans.push(spanFromWords("phone", valueWords));
          }
        }
      }
    }

    // 4. Unlabeled Philippine address lines (e.g. "123 Rizal St., Brgy. Poblacion, Makati").
    if (!addressMatchedOnLine && looksLikeAddressLine(line)) {
      spans.push(spanFromWords("address", line));
    }
  }

  // Clamp, pad, sort, and merge overlapping same-kind boxes on the same line.
  const padded = spans
    .map((span) => clampAndPadSpan(span, imageWidth, imageHeight))
    .filter(
      (
        item,
      ): item is {
        x: number;
        y: number;
        width: number;
        height: number;
        kind: PiiKind;
      } => item !== null,
    )
    .sort((a, b) => a.y - b.y || a.x - b.x);

  const merged: typeof padded = [];
  for (const box of padded) {
    const existing = merged.find((candidate) =>
      boxesOverlapOrTouchSameLine(candidate, box),
    );
    if (existing) {
      const right = Math.max(existing.x + existing.width, box.x + box.width);
      const bottom = Math.max(existing.y + existing.height, box.y + box.height);
      existing.x = Math.min(existing.x, box.x);
      existing.y = Math.min(existing.y, box.y);
      existing.width = right - existing.x;
      existing.height = bottom - existing.y;
    } else {
      merged.push({ ...box });
    }
  }

  return merged.map((box, index) => ({
    id: `pii-${index}`,
    x: box.x,
    y: box.y,
    width: box.width,
    height: box.height,
    kind: box.kind,
    label: KIND_LABELS[box.kind],
    enabled: true,
  }));
}

/**
 * Creates a manual blackout box covering the top header strip of a vaccine
 * card (where clinic headers typically place owner name and address fields).
 *
 * @param imageWidth - Width of the card photo in pixels.
 * @param imageHeight - Height of the card photo in pixels.
 * @param id - Optional custom box id.
 * @returns An enabled manual `RedactionBox`.
 */
export function createHeaderCoverBox(
  imageWidth: number,
  imageHeight: number,
  id: string = "manual-header",
): RedactionBox {
  const width = Math.max(1, Math.round(imageWidth));
  const height = Math.max(1, Math.round(imageHeight));
  const x = Math.round(width * 0.04);
  const y = Math.round(height * 0.03);
  return {
    id,
    x,
    y,
    width: Math.max(1, Math.round(width * 0.92)),
    height: Math.max(1, Math.round(height * 0.22)),
    kind: "manual",
    label: "Top of card",
    enabled: true,
  };
}

/**
 * Paints solid opaque blackout rectangles onto a 2D canvas context for every
 * enabled `RedactionBox`.
 *
 * @param ctx - 2D canvas context already containing the card photo.
 * @param imageWidth - Canvas width in pixels.
 * @param imageHeight - Canvas height in pixels.
 * @param boxes - Candidate blackout boxes (only `enabled: true` are painted).
 * @returns The number of boxes painted.
 */
export function paintRedactionBoxesOnCanvas(
  ctx: RedactionCanvasContext,
  imageWidth: number,
  imageHeight: number,
  boxes: readonly RedactionBox[],
): number {
  if (
    !Number.isFinite(imageWidth) ||
    !Number.isFinite(imageHeight) ||
    imageWidth <= 0 ||
    imageHeight <= 0
  ) {
    return 0;
  }

  let painted = 0;
  ctx.save();
  try {
    ctx.fillStyle = BLACKOUT_FILL;
    for (const box of boxes) {
      if (!box.enabled) continue;
      if (
        !Number.isFinite(box.x) ||
        !Number.isFinite(box.y) ||
        !Number.isFinite(box.width) ||
        !Number.isFinite(box.height)
      ) {
        continue;
      }
      const left = Math.max(0, Math.floor(box.x));
      const top = Math.max(0, Math.floor(box.y));
      const right = Math.min(imageWidth, Math.ceil(box.x + box.width));
      const bottom = Math.min(imageHeight, Math.ceil(box.y + box.height));
      const w = right - left;
      const h = bottom - top;
      if (w <= 0 || h <= 0) continue;

      ctx.fillRect(left, top, w, h);
      painted++;
    }
  } finally {
    ctx.restore();
  }
  return painted;
}

/**
 * Applies all enabled blackout boxes onto a vaccine card photo in the
 * browser, returning a new JPEG `Blob` with those regions permanently
 * painted solid black.
 *
 * When no boxes are enabled (or canvas decoding isn't available), returns
 * the original `source` blob unchanged.
 *
 * @param source - Cleaned card photo blob.
 * @param boxes - Redaction boxes confirmed by the owner.
 * @returns A redacted JPEG blob, or `source` if nothing needed blacking out.
 */
export async function applyRedactionBoxes(
  source: Blob,
  boxes: readonly RedactionBox[],
): Promise<Blob> {
  const activeBoxes = boxes.filter((box) => box.enabled);
  if (activeBoxes.length === 0) return source;
  if (
    typeof createImageBitmap !== "function" ||
    typeof document === "undefined"
  ) {
    return source;
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(source);
  } catch {
    return source;
  }

  try {
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return source;

    ctx.drawImage(bitmap, 0, 0);
    const painted = paintRedactionBoxesOnCanvas(
      ctx,
      canvas.width,
      canvas.height,
      activeBoxes,
    );
    if (painted === 0) return source;

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.9),
    );
    return blob ?? source;
  } finally {
    bitmap.close();
  }
}

/** Reads pixel dimensions of an image blob without crashing in non-browser runtimes. */
export async function readImageDimensions(
  image: Blob,
): Promise<{ width: number; height: number }> {
  if (typeof createImageBitmap !== "function") {
    return { width: 0, height: 0 };
  }
  try {
    const bitmap = await createImageBitmap(image);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return { width: 0, height: 0 };
  }
}

async function isOcrAssetReachable(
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
 * Runs on-device OCR to suggest blackout boxes over personal information
 * (owner names, addresses, phone numbers, email addresses) on a vaccine card.
 *
 * `tesseract.js` is loaded strictly via dynamic `import()` inside this
 * function and never ships in the initial page bundle. Uses self-hosted
 * language data under `langPath` (default `"/ocr"`) so no outside fetch is
 * needed. If offline OCR isn't hosted or supported in the current runtime,
 * resolves cleanly with `status: "unavailable"` and `boxes: []`.
 *
 * @param image - The prepared card photo blob.
 * @param options - Optional self-hosted OCR asset paths or test runner.
 * @returns Detection status, suggested blackout boxes, and image dimensions.
 */
export async function detectCardPii(
  image: Blob,
  options: DetectCardPiiOptions = {},
): Promise<CardPiiDetectionResult> {
  if (options.ocrRunner) {
    try {
      const { words, width, height } = await options.ocrRunner(image);
      const boxes = detectPiiBoxesFromWords(words, width, height);
      return {
        status: boxes.length > 0 ? "detected" : "none",
        boxes,
        imageWidth: width,
        imageHeight: height,
      };
    } catch {
      return {
        status: "unavailable",
        boxes: [],
        imageWidth: 0,
        imageHeight: 0,
      };
    }
  }

  const { width: imageWidth, height: imageHeight } =
    await readImageDimensions(image);

  if (typeof Worker === "undefined") {
    return { status: "unavailable", boxes: [], imageWidth, imageHeight };
  }

  const langPath = (options.langPath ?? DEFAULT_OCR_LANG_PATH).replace(
    /\/+$/,
    "",
  );
  const timeoutMs =
    options.assetCheckTimeoutMs ?? DEFAULT_ASSET_CHECK_TIMEOUT_MS;
  const langReady = await isOcrAssetReachable(
    `${langPath}/eng.traineddata.gz`,
    timeoutMs,
  );
  if (!langReady) {
    return { status: "unavailable", boxes: [], imageWidth, imageHeight };
  }

  let worker: Awaited<
    ReturnType<(typeof import("tesseract.js"))["createWorker"]>
  > | null = null;
  try {
    const tesseract = await import("tesseract.js");
    worker = await tesseract.createWorker("eng", undefined, {
      langPath,
      ...(options.workerPath ? { workerPath: options.workerPath } : {}),
      ...(options.corePath ? { corePath: options.corePath } : {}),
      errorHandler: () => {
        // Handled through promise rejection so worker failures degrade cleanly.
      },
    });

    // Tesseract.js v7 omits structured word blocks unless `blocks: true` is asked for.
    const result = await worker.recognize(
      image,
      {},
      { text: true, blocks: true },
    );
    const words: OcrWord[] = [];
    for (const block of result.data.blocks ?? []) {
      for (const paragraph of block.paragraphs) {
        for (const line of paragraph.lines) {
          for (const word of line.words) {
            words.push({
              text: word.text,
              bbox: word.bbox,
              confidence: word.confidence,
            });
          }
        }
      }
    }

    const boxes = detectPiiBoxesFromWords(words, imageWidth, imageHeight);
    return {
      status: boxes.length > 0 ? "detected" : "none",
      boxes,
      imageWidth,
      imageHeight,
    };
  } catch {
    return { status: "unavailable", boxes: [], imageWidth, imageHeight };
  } finally {
    if (worker) {
      await worker.terminate().catch(() => undefined);
    }
  }
}

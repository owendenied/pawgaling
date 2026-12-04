import "server-only";

import { generateText, Output } from "ai";

import { manilaDay } from "@/lib/format/dates";
import { dateSchema } from "@/lib/types/common";
import type { RecordKind } from "@/lib/types/records";

import { hashInput, readCache, writeCache } from "../cache";
import { fixtures } from "../fixtures";
import { routeCall } from "../router";
import type { PetContext } from "../prompts/safety";
import {
  RECORD_SCAN_PROMPT_VERSION,
  recordScanPrompt,
} from "../prompts/record-scan.v1";
import {
  recordScanOutputSchema,
  type RecordScanOutput,
} from "../schemas/record-scan";

/** Gemini usually answers in a few seconds; past this, offer a retry. */
const TIMEOUT_MS = 30_000;

/**
 * How long each model but the last gets. A card photo usually comes
 * back in a few seconds; past this the next model starts.
 */
const FAIL_FAST_MS = 10_000;

/** More lines than any real card; the rest is ignored. */
const MAX_ITEMS = 30;

// Amounts that sometimes sit next to a name on the card ("1 tab", "2 ml").
// The app records what was given, never how much.
const AMOUNT =
  /\b\d+(?:[.,]\d+)?\s*(?:mg|mcg|ml|cc|g|kg|lbs?|tabs?|tablets?|caps?|capsules?|drops?)\b\.?/gi;

/** One card line, cleaned, for the owner to check before it's saved. */
export interface ScannedRecord {
  kind: RecordKind;
  name: string;
  /** "YYYY-MM-DD", or null for the owner to type in. */
  givenOn: string | null;
  nextDueOn: string | null;
}

export interface RecordScan {
  items: ScannedRecord[];
  /** Some of the card couldn't be read; the owner may need to add lines. */
  partlyUnreadable: boolean;
}

function realDate(value: string | null): string | null {
  return value !== null && dateSchema.safeParse(value).success ? value : null;
}

/**
 * Turns the model's answer into lines the owner can check: names without
 * amounts and at most 80 characters, and only real dates. A date given in
 * the future, or a next due date before the date given, is dropped as a
 * misreading. Lines without a name are dropped. Anything dropped marks the
 * scan as partly unreadable, so the owner knows to look.
 *
 * @param output - The validated model answer (or fixture).
 * @param today - Today's date in Manila, "YYYY-MM-DD".
 * @returns The lines and whether parts couldn't be read.
 */
export function cleanRecordScan(
  output: RecordScanOutput,
  today: string,
): RecordScan {
  let partlyUnreadable = output.partlyUnreadable;
  const items: ScannedRecord[] = [];
  for (const item of output.items.slice(0, MAX_ITEMS)) {
    const name = item.name
      .replace(AMOUNT, "")
      .replace(/\s+/g, " ")
      .replace(/^[\s,;:–-]+|[\s,;:–-]+$/g, "")
      .slice(0, 80)
      .trim();
    if (name === "") {
      partlyUnreadable = true;
      continue;
    }
    let givenOn = realDate(item.givenOn);
    if (givenOn !== null && givenOn > today) givenOn = null;
    let nextDueOn = realDate(item.nextDueOn);
    if (nextDueOn !== null && givenOn !== null && nextDueOn < givenOn) {
      nextDueOn = null;
    }
    if (
      (item.givenOn !== null && givenOn === null) ||
      (item.nextDueOn !== null && nextDueOn === null)
    ) {
      partlyUnreadable = true;
    }
    items.push({ kind: item.kind, name, givenOn, nextDueOn });
  }
  return { items, partlyUnreadable };
}

/**
 * The recorded answer for mock mode and the demo: a card with two
 * vaccines and a deworming line.
 *
 * @returns The fixture, validated like a live answer.
 */
export function mockRecordScan(): RecordScanOutput {
  return recordScanOutputSchema.parse(fixtures.recordScan.vaccineCard);
}

/**
 * Card photo → record lines, live. Answers from the cache when this
 * owner's photo was read before with this prompt version; otherwise makes
 * one routed call to the AI_MODELS_LIGHT models and caches the answer
 * with its raw text.
 *
 * @param input - The owner, the pet as described, and the photo's bytes
 *   as the server read them from storage.
 * @returns The validated answer, before `cleanRecordScan`.
 * @throws AiUnavailableError when no model answered usefully.
 */
export async function scanRecordCard(input: {
  ownerId: string;
  pet: PetContext;
  photo: Uint8Array<ArrayBuffer>;
}): Promise<RecordScanOutput> {
  const now = new Date();
  const meta = new TextEncoder().encode(
    JSON.stringify({ pet: input.pet, today: manilaDay(now) }),
  );
  const combined = new Uint8Array(meta.length + input.photo.length);
  combined.set(meta);
  combined.set(input.photo, meta.length);
  const key = {
    ownerId: input.ownerId,
    task: "record_scan" as const,
    inputHash: await hashInput(combined),
    promptVersion: RECORD_SCAN_PROMPT_VERSION,
  };
  const cached = await readCache(key, recordScanOutputSchema);
  if (cached) return cached.output;

  const { result, model } = await routeCall({
    task: "record_scan",
    ownerId: input.ownerId,
    timeoutMs: TIMEOUT_MS,
    failFastMs: FAIL_FAST_MS,
    call: async (languageModel, attempt) => {
      const answer = await generateText({
        model: languageModel,
        ...recordScanPrompt(input.pet, input.photo, now),
        output: Output.object({ schema: recordScanOutputSchema }),
        maxRetries: 0,
        timeout: attempt.timeoutMs,
        providerOptions: attempt.providerOptions,
      });
      return { output: answer.output, raw: answer.text };
    },
  });

  try {
    await writeCache(key, {
      model,
      rawOutput: result.raw,
      output: result.output,
    });
  } catch (error) {
    // The owner still gets the answer; the next read just isn't cached.
    console.error(error);
  }
  return result.output;
}

"use client";

import { useCallback, useState } from "react";

import {
  triageEventSchema,
  type TriageEvent,
  type TriageProblem,
  type TriageStep,
} from "@/lib/types/check";

/** The waiting screen's lines for a saved check, in the order they run. */
export function triageStepLabels(look: string): string[] {
  return ["Checking for urgent signs", look, "Writing up what we found"];
}

const STEP_INDEX: Record<TriageStep, number> = {
  urgent: 0,
  media: 1,
  ai: 1,
  safety: 2,
};

/**
 * Which of `triageStepLabels` is in progress.
 *
 * @param step - The last step the route reported, or null before the first.
 * @returns The line's index.
 */
export function triageStepIndex(step: TriageStep | null): number {
  return step ? STEP_INDEX[step] : 0;
}

// The route sends one JSON event per line; a chunk can end mid-line.
async function* readEvents(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (line.trim()) yield triageEventSchema.parse(JSON.parse(line));
    }
  }
}

/** Where a symptom check's triage runs. */
export const triageEndpoint = (checkId: string) =>
  `/api/checks/${checkId}/triage`;

/** Where a check-in's follow-up comparison runs. */
export const followUpEndpoint = (checkInId: string) =>
  `/api/check-ins/${checkInId}/follow-up`;

/**
 * Runs triage on a saved check (or the follow-up comparison on an
 * answered check-in) through its streaming route, following its steps
 * for the waiting screen.
 *
 * @returns The last step, the problem if the run couldn't finish, and
 *   `run`, which resolves true once the result is saved.
 */
export function useTriage(endpoint: (id: string) => string = triageEndpoint) {
  const [step, setStep] = useState<TriageStep | null>(null);
  const [problem, setProblem] = useState<TriageProblem | null>(null);

  const run = useCallback(
    async (checkId: string): Promise<boolean> => {
      setStep(null);
      setProblem(null);
      let last: TriageEvent | null = null;
      try {
        const response = await fetch(endpoint(checkId), {
          method: "POST",
        });
        if (!response.ok || !response.body)
          throw new Error(response.statusText);
        for await (const event of readEvents(response.body)) {
          last = event;
          if (event.type === "step") setStep(event.step);
        }
      } catch {
        // A dropped connection is a problem the owner can retry.
      }
      if (last?.type === "done") return true;
      setProblem(last?.type === "problem" ? last.reason : "error");
      return false;
    },
    [endpoint],
  );

  return { step, problem, run };
}

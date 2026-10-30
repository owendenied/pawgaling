import "server-only";

import type { TriageEvent } from "@/lib/types/check";

import { AiUnavailableError } from "./router";

/**
 * Runs one AI step for the waiting screen and streams its progress as
 * newline-delimited JSON (`TriageEvent`): each step, then "done" or a
 * problem the owner can retry. Used by the triage and follow-up routes.
 *
 * If the owner leaves, the run still finishes, so its result is saved
 * for the page that shows it; there's just no one left to tell.
 *
 * @param run - The work, reporting each step through `send`; it saves
 *   its result before returning.
 * @returns The streaming response.
 */
export function streamRun(
  run: (send: (event: TriageEvent) => void) => Promise<void>,
): Response {
  const encoder = new TextEncoder();
  let listening = true;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: TriageEvent) => {
        if (!listening) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          listening = false;
        }
      };
      try {
        await run(send);
        send({ type: "done" });
      } catch (error) {
        if (!(error instanceof AiUnavailableError)) console.error(error);
        send({
          type: "problem",
          reason: error instanceof AiUnavailableError ? error.reason : "error",
        });
      } finally {
        if (listening) controller.close();
      }
    },
    cancel() {
      listening = false;
    },
  });
  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

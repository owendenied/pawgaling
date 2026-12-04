import { mockTriage, runTriage } from "@/lib/ai/pipelines/triage";
import { aiMode } from "@/lib/ai/models";
import { streamRun } from "@/lib/ai/stream-run";
import { getViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { getBreedRisks } from "@/lib/data/breed-risks";
import { getCheck } from "@/lib/data/checks";
import { getRedFlagRules } from "@/lib/data/red-flags";
import { readStoredFiles } from "@/lib/media/read-files";
import { breedRisksFor } from "@/lib/pets/breed-risks";
import { finalizeCheck } from "@/lib/safety/finalize";
import { matchRedFlags } from "@/lib/safety/red-flags";
import { acquireLock, checkRateLimit } from "@/lib/security/rate-limit";
import type { SymptomCheck, TriageEvent } from "@/lib/types/check";
import type { Pet } from "@/lib/types/pet";

/*
 * Reading the media, up to three models timing out in turn (45 s each)
 * and saving fit inside this; Vercel Hobby stops functions at 300 s.
 */
export const maxDuration = 180;

/*
 * The whole run, reporting each step. The red-flag rules run first again,
 * in case saving an urgent check's result failed, and finalizeCheck runs
 * them once more on the AI's answer.
 */
async function triageCheck(
  ownerId: string,
  check: SymptomCheck,
  pet: Pet,
  send: (event: TriageEvent) => void,
) {
  send({ type: "step", step: "urgent" });
  const rules = await getRedFlagRules();
  const redFlagMatches = matchRedFlags(rules, {
    species: pet.species,
    answers: check.answers,
    texts: [check.description],
  });
  if (redFlagMatches.length > 0) {
    await finalizeCheck({ checkId: check.id, ownerId, redFlagMatches });
    return;
  }

  send({ type: "step", step: "media" });
  const input = {
    ownerId,
    pet,
    description: check.description,
    bodyRegion: check.bodyRegion,
    personBitten: check.personBitten,
    breedRisks: breedRisksFor(await getBreedRisks(), pet).map(
      ({ risk, note }) => ({ risk, note }),
    ),
    media: await readStoredFiles(check.media),
  };

  send({ type: "step", step: "ai" });
  const answer =
    aiMode() === "live" ? await runTriage(input) : await mockTriage(input);

  send({ type: "step", step: "safety" });
  await finalizeCheck({
    checkId: check.id,
    ownerId,
    redFlagMatches: [],
    triage: { answer, rules, species: pet.species },
  });
}

/**
 * Runs triage on a saved check and streams its progress to the waiting
 * screen as newline-delimited JSON (`TriageEvent`): each step, then
 * "done" or a problem the owner can retry. Nothing reaches the owner
 * until finalizeCheck has saved the result; the result page reads it.
 *
 * A check that is already finished just reports "done", so a retry or a
 * second tab never makes another AI call.
 */
export async function POST(
  _request: Request,
  ctx: RouteContext<"/api/checks/[id]/triage">,
) {
  const viewer = await getViewer();
  if (viewer?.kind !== "owner") return new Response(null, { status: 401 });
  if (!checkRateLimit(`triage:${viewer.userId}`, 10, 60_000)) {
    return new Response(null, { status: 429 });
  }
  const check = await getCheck((await ctx.params).id);
  const pet = (await getPets()).find((item) => item.id === check?.petId);
  if (!check || !pet) return new Response(null, { status: 404 });

  // Prevent parallel POST requests for the same check from launching duplicate
  // storage downloads and Gemini calls (TOCTOU race on `status === "analyzing"`).
  const release =
    check.status === "analyzing"
      ? acquireLock(`triage:${check.id}`, maxDuration * 1000)
      : null;
  if (check.status === "analyzing" && !release) {
    return new Response(null, { status: 409 });
  }

  // A finished check only reports "done": no second AI call.
  return streamRun(async (send) => {
    try {
      if (check.status === "analyzing") {
        await triageCheck(viewer.userId, check, pet, send);
      }
    } finally {
      release?.();
    }
  });
}

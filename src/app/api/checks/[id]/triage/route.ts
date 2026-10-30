import { mockTriage, runTriage } from "@/lib/ai/pipelines/triage";
import { aiMode } from "@/lib/ai/models";
import { AiUnavailableError } from "@/lib/ai/router";
import { getViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { getBreedRisks } from "@/lib/data/breed-risks";
import { getCheck } from "@/lib/data/checks";
import { getRedFlagRules } from "@/lib/data/red-flags";
import { PET_MEDIA_BUCKET, typeOfPath } from "@/lib/media/storage";
import { breedRisksFor } from "@/lib/pets/breed-risks";
import { finalizeCheck } from "@/lib/safety/finalize";
import { matchRedFlags } from "@/lib/safety/red-flags";
import { createClient } from "@/lib/supabase/server";
import type { SymptomCheck, TriageEvent } from "@/lib/types/check";
import type { Pet } from "@/lib/types/pet";

/*
 * Reading the media, one Gemini call (60 s timeout) and saving fit well
 * inside this; Vercel Hobby stops functions at 300 s.
 */
export const maxDuration = 120;

/*
 * Reads the check's files as the owner, so storage policies apply, and
 * sends them inline: they were capped and compressed before upload.
 */
async function readMedia(media: SymptomCheck["media"]) {
  const supabase = await createClient();
  return Promise.all(
    media.map(async ({ kind, path }) => {
      const type = typeOfPath(path);
      const { data, error } = await supabase.storage
        .from(PET_MEDIA_BUCKET)
        .download(path);
      if (error || !type) throw new Error(`Couldn't read ${path}`);
      return { kind, type, bytes: new Uint8Array(await data.arrayBuffer()) };
    }),
  );
}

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
    media: await readMedia(check.media),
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
  const check = await getCheck((await ctx.params).id);
  const pet = (await getPets()).find((item) => item.id === check?.petId);
  if (!check || !pet) return new Response(null, { status: 404 });

  const encoder = new TextEncoder();
  // If the owner leaves, the run still finishes, so the result is saved
  // for the check's page; there's just no one to tell.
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
        if (check.status === "analyzing") {
          await triageCheck(viewer.userId, check, pet, send);
        }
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

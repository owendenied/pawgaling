import { aiMode } from "@/lib/ai/models";
import { mockFollowUp, runFollowUp } from "@/lib/ai/pipelines/follow-up";
import { streamRun } from "@/lib/ai/stream-run";
import { getViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { getCheck } from "@/lib/data/checks";
import { getCheckIn, getPetRecovery } from "@/lib/data/recovery";
import { getRedFlagRules } from "@/lib/data/red-flags";
import { manilaDay } from "@/lib/format/dates";
import { readStoredFiles } from "@/lib/media/read-files";
import { finalizeCheckIn } from "@/lib/safety/finalize";
import { matchRedFlags } from "@/lib/safety/red-flags";
import { acquireLock, checkRateLimit } from "@/lib/security/rate-limit";
import type { TriageEvent } from "@/lib/types/check";
import type { Pet } from "@/lib/types/pet";
import type { CheckIn, RecoveryPlan } from "@/lib/types/recovery";
import { URGENCY_LABELS } from "@/lib/types/urgency";

/*
 * Reading two clips, up to three models timing out in turn (45 s each)
 * and saving fit inside this; Vercel Hobby stops functions at 300 s.
 */
export const maxDuration = 180;

// A clip shows more than a photo, so it's the one compared.
function pickVisual<T extends { kind: string }>(media: readonly T[]) {
  return (
    media.find((item) => item.kind === "video") ??
    media.find((item) => item.kind === "photo")
  );
}

/*
 * The whole comparison, reporting each step. A red flag in the owner's
 * notes finalizes the check-in as go_now without the AI; otherwise
 * finalizeCheckIn checks the rules again on the AI's answer.
 */
async function compareCheckIn(
  ownerId: string,
  checkIn: CheckIn,
  plan: RecoveryPlan,
  pet: Pet,
  send: (event: TriageEvent) => void,
) {
  const answers = checkIn.answers;
  if (!answers) throw new Error(`Check-in ${checkIn.id} isn't answered`);
  const finalize = {
    checkInId: checkIn.id,
    planId: plan.id,
    ownerId,
    species: pet.species,
    answers,
    notes: checkIn.notes,
    planUrgency: plan.urgency,
  };

  send({ type: "step", step: "urgent" });
  const rules = await getRedFlagRules();
  const notesMatch = matchRedFlags(rules, {
    species: pet.species,
    answers: {},
    texts: [checkIn.notes ?? ""],
  });
  if (notesMatch.length > 0) {
    await finalizeCheckIn({ ...finalize, rules, answer: null });
    return;
  }

  send({ type: "step", step: "media" });
  const [source, recovery] = await Promise.all([
    plan.sourceCheckId ? getCheck(plan.sourceCheckId) : null,
    getPetRecovery(pet.id),
  ]);
  const first = source && pickVisual(source.media);
  const today = pickVisual(checkIn.media);
  const files = await readStoredFiles([first, today].filter((item) => !!item));
  const earlier = recovery.checkIns
    .filter(
      (item) =>
        item.planId === plan.id && item.id !== checkIn.id && item.result,
    )
    .map((item) => ({
      on: manilaDay(item.completedAt ?? item.dueAt),
      summary:
        item.result?.ai?.summary ??
        item.result?.redFlagMatches[0]?.message ??
        "",
    }));
  const input = {
    ownerId,
    pet,
    plan,
    start: source?.result
      ? `${
          source.result.ai?.summary ??
          source.result.redFlagMatches[0]?.message ??
          plan.title
        } (${URGENCY_LABELS[source.result.urgency]})`
      : plan.title,
    earlier,
    answers,
    watchFor: plan.watchFor,
    notes: checkIn.notes,
    media: files.map((file, index) => ({
      ...file,
      when: first && index === 0 ? ("first" as const) : ("today" as const),
    })),
  };

  send({ type: "step", step: "ai" });
  const answer =
    aiMode() === "live"
      ? await runFollowUp(input)
      : await mockFollowUp(answers);

  send({ type: "step", step: "safety" });
  await finalizeCheckIn({ ...finalize, rules, answer });
}

/**
 * Runs the follow-up comparison on an answered check-in and streams its
 * progress to the waiting screen, like triage. Nothing reaches the owner
 * until finalizeCheckIn has saved the result and updated the plan; the
 * check-in's page reads it. A check-in that already has its result just
 * reports "done", so a retry never makes another AI call.
 */
export async function POST(
  _request: Request,
  ctx: RouteContext<"/api/check-ins/[id]/follow-up">,
) {
  const viewer = await getViewer();
  if (viewer?.kind !== "owner") return new Response(null, { status: 401 });
  if (!checkRateLimit(`followup:${viewer.userId}`, 10, 60_000)) {
    return new Response(null, { status: 429 });
  }
  const found = await getCheckIn((await ctx.params).id);
  const pet = (await getPets()).find((item) => item.id === found?.plan.petId);
  if (!found || !pet || !found.checkIn.completedAt) {
    return new Response(null, { status: 404 });
  }
  const { checkIn, plan } = found;
  const release = !checkIn.result
    ? acquireLock(`followup:${checkIn.id}`, maxDuration * 1000)
    : null;
  if (!checkIn.result && !release) {
    return new Response(null, { status: 409 });
  }
  return streamRun(async (send) => {
    try {
      if (!checkIn.result) {
        await compareCheckIn(viewer.userId, checkIn, plan, pet, send);
      }
    } finally {
      release?.();
    }
  });
}

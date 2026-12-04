import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { QueueMoment } from "@/components/avatar/queue-moment";
import { FinishCheck } from "@/components/check/finish-check";
import { EmergencyView } from "@/components/check/result-views";
import { CheckInResult } from "@/components/lambing/check-in-result";
import {
  CheckInMedia,
  MEDIA_NAMES,
} from "@/components/recovery/check-in-media";
import { FollowUpResult } from "@/components/recovery/follow-up-result";
import { healingTimeline } from "@/components/recovery/timeline-model";
import { Page } from "@/components/shell/page";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { getCheck, getCheckMediaUrls } from "@/lib/data/checks";
import { getCheckIn, getPetRecovery } from "@/lib/data/recovery";
import { getLook } from "@/lib/design/get-look";
import { formatDay, formatDayAndTime } from "@/lib/format/dates";
import type { MediaKind } from "@/lib/types/media";

import { deleteCheckInMedia } from "./actions";

export const metadata: Metadata = { title: "Check-in result" };

export default async function CheckInResultPage({
  params,
}: PageProps<"/recovery/check-in/[id]">) {
  const now = new Date();
  const found = await getCheckIn((await params).id);
  const pet = (await getPets()).find((item) => item.id === found?.plan.petId);
  if (!found || !pet) notFound();
  const { checkIn, plan } = found;
  if (!checkIn.completedAt) redirect(`/recovery/check-in?pet=${pet.id}`);
  const title = `${pet.name}'s check-in`;
  const when = formatDayAndTime(checkIn.completedAt, now);

  if (!checkIn.result) {
    // Saved, but the comparison didn't finish: e.g. the owner left, or
    // the AI was busy.
    return (
      <Page mood="results" title={title} description={when}>
        <FinishCheck
          checkId={checkIn.id}
          pet={pet}
          look="Comparing with the first clip"
          route="follow-up"
          action="Compare it now"
          message="Your check-in is saved, but it hasn't been compared yet."
          back={{
            href: `/recovery?pet=${pet.id}`,
            label: "Back to the recovery plan",
          }}
        />
      </Page>
    );
  }

  if (checkIn.result.urgency === "go_now") {
    return (
      <EmergencyView
        pet={pet}
        check={null}
        result={checkIn.result}
        bitten={false}
      />
    );
  }

  // "Raised" compares with the previous result: the last check-in's, or
  // the one that started the plan.
  const [recovery, source, media, viewer, look] = await Promise.all([
    getPetRecovery(pet.id),
    plan.sourceCheckId ? getCheck(plan.sourceCheckId) : null,
    getCheckMediaUrls(checkIn),
    requireViewer(),
    getLook(),
  ]);
  const previous = recovery.checkIns
    .filter(
      (item) =>
        item.planId === plan.id &&
        item.id !== checkIn.id &&
        item.result &&
        item.completedAt &&
        Date.parse(item.completedAt) < Date.parse(checkIn.completedAt!),
    )
    .sort((a, b) => Date.parse(a.completedAt!) - Date.parse(b.completedAt!))
    .at(-1);
  const before =
    previous?.result?.urgency ??
    source?.result?.urgency ??
    checkIn.result.urgency;

  // A check-in that went well earns a small happy wave at home next time,
  // never one that's worse or raised the urgency.
  const rank = { monitor: 0, see_vet_soon: 1, go_now: 2 } as const;
  const wentWell =
    checkIn.result.ai !== null &&
    checkIn.result.ai.trend !== "worse" &&
    rank[checkIn.result.urgency] <= rank[before];

  if (look === "lambing") {
    // The day names match the plan's timeline ("Day 2"), and the first
    // day's clip is the check that started the plan.
    const timeline = healingTimeline({
      plan,
      checkIns: recovery.checkIns.filter((item) => item.planId === plan.id),
      petId: pet.id,
      now,
    });
    const sourceMedia = source ? await getCheckMediaUrls(source) : {};
    const trend = checkIn.result.ai?.trend ?? null;
    const files = (Object.keys(MEDIA_NAMES) as MediaKind[]).filter(
      (kind) => media[kind],
    );
    return (
      <>
        {wentWell && <QueueMoment petId={pet.id} moment="wave" />}
        <CheckInResult
          pet={{ id: pet.id, name: pet.name }}
          checkInId={checkIn.id}
          result={checkIn.result}
          before={before}
          when={when}
          then={{
            label: "Day 1",
            note: formatDay(plan.startedOn, now),
            trend: null,
            video: sourceMedia.video ?? null,
            photo: sourceMedia.photo ?? null,
          }}
          now={{
            label:
              timeline.stops.find((stop) => stop.key === checkIn.id)?.label ??
              "Check-in",
            note:
              trend &&
              { better: "Better", same: "Same", worse: "Worse" }[trend],
            trend,
            video: media.video ?? null,
            photo: media.photo ?? null,
          }}
          voiceNote={media.voice_note ?? null}
          files={
            // An owner can delete their own files; the demo's sample clips
            // stay. The comparison already ran, so the result stays.
            viewer.kind === "owner" && files.length > 0
              ? files.map((kind) => (
                  <ConfirmDeleteButton
                    key={kind}
                    label={`Delete ${MEDIA_NAMES[kind]}`}
                    title={`Delete this ${MEDIA_NAMES[kind]}?`}
                    description={`The ${MEDIA_NAMES[kind]} is removed from Pawgaling for good. This check-in's result stays. This can't be undone.`}
                    confirmLabel={`Delete ${MEDIA_NAMES[kind]}`}
                    action={deleteCheckInMedia.bind(null, checkIn.id, kind)}
                  />
                ))
              : undefined
          }
        />
      </>
    );
  }

  return (
    <Page mood="results" title={title} description={when}>
      {wentWell && <QueueMoment petId={pet.id} moment="wave" />}
      <FollowUpResult
        name={pet.name}
        petId={pet.id}
        checkInId={checkIn.id}
        result={checkIn.result}
        before={before}
      />
      <div className="mt-8">
        {/* An owner can delete their own files; the demo's sample clips stay. */}
        <CheckInMedia
          checkInId={checkIn.id}
          name={pet.name}
          media={media}
          deletable={viewer.kind === "owner"}
        />
      </div>
    </Page>
  );
}

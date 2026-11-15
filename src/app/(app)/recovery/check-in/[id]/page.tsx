import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { FinishCheck } from "@/components/check/finish-check";
import { EmergencyView } from "@/components/check/result-views";
import { FollowUpResult } from "@/components/recovery/follow-up-result";
import { Page } from "@/components/shell/page";
import { getPets } from "@/lib/data";
import { getCheck } from "@/lib/data/checks";
import { getCheckIn, getPetRecovery } from "@/lib/data/recovery";
import { formatDayAndTime } from "@/lib/format/dates";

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
  const [recovery, source] = await Promise.all([
    getPetRecovery(pet.id),
    plan.sourceCheckId ? getCheck(plan.sourceCheckId) : null,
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

  return (
    <Page mood="results" title={title} description={when}>
      <FollowUpResult
        name={pet.name}
        petId={pet.id}
        checkInId={checkIn.id}
        result={checkIn.result}
        before={before}
      />
    </Page>
  );
}

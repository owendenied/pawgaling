import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AskPanel } from "@/components/ask/ask-panel";
import { LivePetAvatar } from "@/components/avatar/live-pet-avatar";
import { EmptyState } from "@/components/design/empty-state";
import { UrgencyBadge } from "@/components/design/urgency-badge";
import {
  DoseMarksProvider,
  DoseStreakBadge,
} from "@/components/recovery/dose-marks";
import { DoseTracker } from "@/components/recovery/dose-tracker";
import { DoseWeek } from "@/components/recovery/dose-week";
import { StopPlanButton } from "@/components/recovery/end-plan-buttons";
import { RecoveryView } from "@/components/lambing/recovery-view";
import { HealingTimeline } from "@/components/recovery/healing-timeline";
import { NextUpCard } from "@/components/recovery/next-up-card";
import { ThenAndNow } from "@/components/recovery/then-and-now";
import { healingTimeline } from "@/components/recovery/timeline-model";
import { Page } from "@/components/shell/page";
import { choosePet } from "@/components/shell/pet-switcher";
import { buttonVariants } from "@/components/ui/button";
import { IconTile, Row, RowGroup } from "@/components/ui/row";
import { SummaryIcon, WatchIcon } from "@/components/icons/place-icons";
import { askPanelProps } from "@/lib/ask/panel";
import { requireViewer } from "@/lib/auth/viewer";
import { getLanguage } from "@/lib/copy/language";
import { touches } from "@/lib/copy/touches";
import { getPets } from "@/lib/data";
import { getCheck, getCheckMediaUrls } from "@/lib/data/checks";
import { getPetPhotoUrls } from "@/lib/data/pet-photos";
import { activeRecovery, getPetRecovery } from "@/lib/data/recovery";
import { getLook } from "@/lib/design/get-look";

export const metadata: Metadata = { title: "Recovery plan" };

/**
 * A recovery plan, as time passing: the Next up card with the screen's
 * one main action, the healing timeline from the day the plan started to
 * its last check-in, and this week's doses. The "See a vet if" list is
 * always shown in full: straight after the timeline on phones, and at the
 * top of the rail beside it from 1024px, above the medicines and the vet
 * summary. The main column and the rail fill the space beside the
 * sidebar.
 */
export default async function RecoveryPage({
  searchParams,
}: PageProps<"/recovery">) {
  const now = new Date();
  const viewer = await requireViewer();
  const pets = await getPets();
  const query = await searchParams;
  const pet = choosePet(pets, query.pet);
  if (!pet) notFound();
  const [recovery, photoUrls, language, look] = await Promise.all([
    getPetRecovery(pet.id),
    getPetPhotoUrls(pets),
    getLanguage(),
    getLook(),
  ]);
  const { plan, checkIns, medications } = activeRecovery(recovery);

  if (!plan) {
    return (
      <Page mood="petWorld" title={`${pet.name}'s recovery`} wide>
        <EmptyState
          art={<LivePetAvatar pet={pet} className="w-[120px]" />}
          title={`${pet.name} has no recovery plan right now.`}
          action={
            <Link href={`/check?pet=${pet.id}`} className={buttonVariants()}>
              Check symptoms
            </Link>
          }
        />
      </Page>
    );
  }

  const saving = viewer.kind === "owner";
  const ask = await askPanelProps(pet, { planId: plan.id });
  const planIds = new Set(medications.map((item) => item.id));
  const logs = recovery.doseLogs.filter((log) => planIds.has(log.medicationId));
  const nowIso = now.toISOString();
  const title = touches.getWell(language, pet.name);
  const ending = {
    planId: plan.id,
    petId: pet.id,
    petName: pet.name,
    saving,
  };
  const timeline = healingTimeline({
    plan,
    checkIns,
    petId: pet.id,
    now,
    // Set by a check-in's result on the way back, so its stop pops once.
    justDoneId: typeof query.done === "string" ? query.done : undefined,
  });

  // Then and now: the clip that started the plan beside each finished
  // check-in's, labeled by the timeline's own day names.
  const done = checkIns
    .filter((checkIn) => checkIn.completedAt !== null)
    .sort((a, b) => Date.parse(a.completedAt!) - Date.parse(b.completedAt!));
  const [source, doneMedia] = await Promise.all([
    plan.sourceCheckId ? getCheck(plan.sourceCheckId) : null,
    Promise.all(done.map((checkIn) => getCheckMediaUrls(checkIn))),
  ]);
  const sourceMedia = source ? await getCheckMediaUrls(source) : {};
  const stopLabels = new Map(
    timeline.stops.map((stop) => [stop.key, stop.label]),
  );
  const compared =
    done.length > 0
      ? {
          name: pet.name,
          start: {
            key: "start",
            label: "Day 1",
            trend: null,
            url: sourceMedia.video ?? null,
          },
          checkIns: done.map((checkIn, index) => ({
            key: checkIn.id,
            label: stopLabels.get(checkIn.id) ?? `Check-in ${index + 1}`,
            trend: checkIn.result?.ai?.trend ?? null,
            url: doneMedia[index].video ?? null,
          })),
        }
      : null;

  if (look === "lambing") {
    return (
      <DoseMarksProvider petId={pet.id}>
        <RecoveryView
          title={title}
          pet={{ id: pet.id, name: pet.name }}
          plan={plan}
          timeline={timeline}
          checkIns={checkIns}
          medications={medications}
          logs={logs}
          nowIso={nowIso}
          saving={saving}
          thenAndNow={compared}
          ask={{
            petId: pet.id,
            name: pet.name,
            place: { planId: plan.id },
            ...ask,
          }}
        />
      </DoseMarksProvider>
    );
  }

  return (
    <DoseMarksProvider petId={pet.id}>
      <Page
        mood="petWorld"
        title={title}
        wide="full"
        heading={
          // The title and the plan on the left, the care streak on the
          // right; the urgency sits under the plan's name. The top bar
          // (phones) and the sidebar (desktop) switch pets.
          <header className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="type-title text-ink">{title}</h1>
              <p className="mt-1 type-body">{plan.title}</p>
              <div className="mt-3">
                <UrgencyBadge urgency={plan.urgency} />
              </div>
            </div>
            <DoseStreakBadge
              medications={medications}
              logs={logs}
              nowIso={nowIso}
              className="shrink-0"
            />
          </header>
        }
      >
        {/*
         * One column on phones: what's next, today's medicine, the signs
         * to watch for, then the timeline and the week, so the day's
         * jobs come before the history. From 1024px the two
         * groups become the main column and the rail, each in its own
         * order.
         */}
        <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-x-12">
          <div className="contents lg:flex lg:flex-col lg:gap-8">
            <NextUpCard
              nextUp={timeline.nextUp}
              plan={ending}
              className="order-1"
            />
            <HealingTimeline
              timeline={timeline}
              pet={{
                species: pet.species,
                coat: pet.traits.coatPrimary,
                photoUrl: photoUrls[pet.id],
                traits: { species: pet.species, ...pet.traits },
              }}
              plan={ending}
              className="order-4 surface p-5 md:p-6"
            />
            {compared && (
              <ThenAndNow
                {...compared}
                className="order-5 surface p-5 md:p-6"
              />
            )}
            <DoseWeek
              medications={medications}
              logs={logs}
              nowIso={nowIso}
              saving={saving}
              className="order-5 surface p-5 md:p-6"
            />
            <div className="order-6">
              <AskPanel
                petId={pet.id}
                name={pet.name}
                place={{ planId: plan.id }}
                {...ask}
              />
            </div>
          </div>

          <div className="contents lg:flex lg:flex-col lg:gap-7">
            {/* Safety content: always shown in full, never folded away. */}
            <section
              aria-labelledby="watch-for"
              className="order-3 surface p-5"
            >
              <h2
                id="watch-for"
                className="flex items-center gap-3 type-section text-ink"
              >
                <IconTile tone="papaya">
                  <WatchIcon />
                </IconTile>
                {plan.urgency === "monitor"
                  ? "See a vet if:"
                  : "Go to a vet now if:"}
              </h2>
              <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5 type-body marker:text-muted">
                {plan.watchFor.map((sign) => (
                  <li key={sign}>{sign}</li>
                ))}
              </ul>
            </section>

            <section
              aria-labelledby="medicines"
              className="order-2 flex flex-col gap-5 lg:order-6"
            >
              <h2 id="medicines" className="type-section text-ink">
                Medicines from your vet
              </h2>
              {medications.length === 0 && (
                <p className="type-body">
                  If your vet prescribed a medicine, add it here for dose
                  reminders and a streak.
                </p>
              )}
              {medications.map((medication) => (
                <DoseTracker
                  key={medication.id}
                  medication={medication}
                  logs={logs
                    .filter((log) => log.medicationId === medication.id)
                    .map((log) => log.scheduledFor)}
                  nowIso={nowIso}
                  saving={saving}
                />
              ))}
              {saving && (
                <Link
                  href={`/recovery/medicines/new?pet=${pet.id}`}
                  className={buttonVariants({
                    variant: "secondary",
                    className: "self-start",
                  })}
                >
                  Add a medicine
                </Link>
              )}
            </section>

            <section aria-labelledby="for-the-vet" className="order-7">
              <h2 id="for-the-vet" className="sr-only">
                For the vet
              </h2>
              <RowGroup>
                <Row
                  href={`/summary/${plan.id}`}
                  icon={<SummaryIcon />}
                  tone="sky"
                  label="Vet summary"
                  caption="Every check-in and dose, on one page"
                />
              </RowGroup>
            </section>

            {saving && (
              <div className="order-8 flex">
                <StopPlanButton {...ending} />
              </div>
            )}
          </div>
        </div>
      </Page>
    </DoseMarksProvider>
  );
}

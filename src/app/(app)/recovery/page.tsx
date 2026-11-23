import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { LivePetAvatar } from "@/components/avatar/live-pet-avatar";
import { EmptyState } from "@/components/design/empty-state";
import { UrgencyBadge } from "@/components/design/urgency-badge";
import { PetMenu } from "@/components/home/pet-menu";
import {
  DoseMarksProvider,
  DoseStreakBadge,
} from "@/components/recovery/dose-marks";
import { DoseTracker } from "@/components/recovery/dose-tracker";
import { DoseWeek } from "@/components/recovery/dose-week";
import { StopPlanButton } from "@/components/recovery/end-plan-buttons";
import { HealingTimeline } from "@/components/recovery/healing-timeline";
import { NextUpCard } from "@/components/recovery/next-up-card";
import { healingTimeline } from "@/components/recovery/timeline-model";
import { Page } from "@/components/shell/page";
import { choosePet, PetSwitcher } from "@/components/shell/pet-switcher";
import { buttonVariants } from "@/components/ui/button";
import { requireViewer } from "@/lib/auth/viewer";
import { getLanguage } from "@/lib/copy/language";
import { touches } from "@/lib/copy/touches";
import { getPets } from "@/lib/data";
import { getPetPhotoUrls } from "@/lib/data/pet-photos";
import { activeRecovery, getPetRecovery } from "@/lib/data/recovery";
import { formatAge } from "@/lib/format/dates";
import { cn } from "@/lib/utils";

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
  const [recovery, photoUrls, language] = await Promise.all([
    getPetRecovery(pet.id),
    getPetPhotoUrls(pets),
    getLanguage(),
  ]);
  const { plan, checkIns, medications } = activeRecovery(recovery);

  if (!plan) {
    return (
      <Page mood="petWorld" title={`${pet.name}'s recovery`} wide>
        <PetSwitcher
          pets={pets}
          currentId={pet.id}
          path="/recovery"
          photoUrls={photoUrls}
        />
        <EmptyState
          className="mt-6"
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
  const planIds = new Set(medications.map((item) => item.id));
  const logs = recovery.doseLogs.filter((log) => planIds.has(log.medicationId));
  const nowIso = now.toISOString();
  const title = touches.getWell(language, pet.name);
  // With one pet there's no pet chip, so the streak sits beside the title.
  const many = pets.length > 1;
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

  return (
    <DoseMarksProvider petId={pet.id}>
      <Page
        mood="petWorld"
        title={title}
        wide="full"
        heading={
          // The title block and its badges share one row from 768px. On a
          // phone the long urgency label takes its own row, and the streak
          // sits at the top right, beside the pet chip, as on Home.
          <header className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 md:grid-cols-[minmax(0,1fr)_auto_auto] md:items-center">
            {many && (
              // The sidebar lists the pets from 1024px.
              <PetMenu
                pets={pets.map((item) => ({
                  id: item.id,
                  name: item.name,
                  subtitle: `${item.breed} · ${formatAge(item.birthDate, now)}`,
                  species: item.species,
                  coat: item.traits.coatPrimary,
                  photoUrl: photoUrls[item.id],
                  traits: { species: item.species, ...item.traits },
                }))}
                currentId={pet.id}
                path="/recovery"
                className="col-start-1 row-start-1 mb-3 justify-self-start lg:hidden"
              />
            )}
            <div
              className={cn(
                "row-start-2 min-w-0",
                many ? "col-span-2 md:col-span-1" : "col-start-1",
              )}
            >
              <h1 className="type-title text-ink">{title}</h1>
              <p className="mt-1 type-body">{plan.title}</p>
            </div>
            <DoseStreakBadge
              medications={medications}
              logs={logs}
              nowIso={nowIso}
              className={cn(
                "col-start-2 self-start md:col-start-3 md:row-start-2 md:self-center",
                many ? "row-start-1" : "row-start-2",
              )}
            />
            <div className="col-span-2 row-start-3 mt-3 md:col-span-1 md:col-start-2 md:row-start-2 md:mt-0">
              <UrgencyBadge urgency={plan.urgency} />
            </div>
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
              className="order-4"
            />
            <DoseWeek
              medications={medications}
              logs={logs}
              nowIso={nowIso}
              saving={saving}
              className="order-5"
            />
          </div>

          <div className="contents lg:flex lg:flex-col lg:gap-7">
            {/* Safety content: always shown in full, never folded away. */}
            <section
              aria-labelledby="watch-for"
              className="order-3 rounded-card bg-cloud p-5"
            >
              <h2 id="watch-for" className="type-section text-ink">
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

            <section
              aria-labelledby="for-the-vet"
              className="order-7 border-t-2 border-line pt-6"
            >
              <h2 id="for-the-vet" className="type-section text-ink">
                For the vet
              </h2>
              <p className="mt-1 type-body">
                Every check-in and dose, on one page.
              </p>
              <Link
                href={`/summary/${plan.id}`}
                className={buttonVariants({
                  variant: "secondary",
                  className: "mt-4",
                })}
              >
                Vet summary
              </Link>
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

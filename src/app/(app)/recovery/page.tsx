import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { LivePetAvatar } from "@/components/avatar/live-pet-avatar";
import { EmptyState } from "@/components/design/empty-state";
import { UrgencyBadge } from "@/components/design/urgency-badge";
import {
  DoseMarksProvider,
  DoseStreakBadge,
} from "@/components/recovery/dose-marks";
import { DoseTracker } from "@/components/recovery/dose-tracker";
import { StopPlanButton } from "@/components/recovery/end-plan-buttons";
import { pathNodes } from "@/components/recovery/path-nodes";
import { RecoveryPath } from "@/components/recovery/recovery-path";
import { Page } from "@/components/shell/page";
import { choosePet, PetSwitcher } from "@/components/shell/pet-switcher";
import { buttonVariants } from "@/components/ui/button";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { getPetPhotoUrls } from "@/lib/data/pet-photos";
import { activeRecovery, getPetRecovery } from "@/lib/data/recovery";
import { daysFrom } from "@/lib/format/dates";

export const metadata: Metadata = { title: "Recovery plan" };

const RAIL_CARD = "rounded-card border-2 border-line bg-snow p-5";

export default async function RecoveryPage({
  searchParams,
}: PageProps<"/recovery">) {
  const now = new Date();
  const viewer = await requireViewer();
  const pets = await getPets();
  const pet = choosePet(pets, (await searchParams).pet);
  const photoUrls = await getPetPhotoUrls(pets);
  if (!pet) notFound();
  const recovery = await getPetRecovery(pet.id);
  const {
    plan,
    checkIns,
    latestCheckIn,
    nextCheckIn: next,
    medications,
  } = activeRecovery(recovery);

  if (!plan) {
    return (
      <Page mood="petWorld" title="Recovery plan">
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
  const checkInHref = `/recovery/check-in?pet=${pet.id}`;
  // On phones the check-in also sits in a footer once it's due (today
  // or late), so it's always one thumb away.
  const due = next !== null && daysFrom(now, next.dueAt) <= 0;
  const planIds = new Set(medications.map((item) => item.id));
  const logs = recovery.doseLogs.filter((log) => planIds.has(log.medicationId));
  const nowIso = now.toISOString();

  return (
    <DoseMarksProvider>
      <Page
        mood="petWorld"
        title={`Pagaling ka, ${pet.name}!`}
        description={plan.title}
        wide
      >
        <div className="flex flex-col gap-4">
          <PetSwitcher
            pets={pets}
            currentId={pet.id}
            path="/recovery"
            photoUrls={photoUrls}
          />
          <div className="flex flex-wrap items-center gap-3">
            <UrgencyBadge urgency={plan.urgency} />
            <DoseStreakBadge
              medications={medications}
              logs={logs}
              nowIso={nowIso}
            />
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-12">
          <RecoveryPath
            nodes={pathNodes({ plan, checkIns, petId: pet.id, now })}
            petState={{ pet, activePlan: plan, latestCheckIn }}
            plan={{
              planId: plan.id,
              petId: pet.id,
              petName: pet.name,
              saving,
            }}
          />

          <div className="flex flex-col gap-6">
            {/* Safety content: always shown in full, never folded away. */}
            <section aria-labelledby="watch-for" className={RAIL_CARD}>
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
              className={`${RAIL_CARD} flex flex-col gap-5`}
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

            <section aria-labelledby="for-the-vet" className={RAIL_CARD}>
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
              <StopPlanButton
                planId={plan.id}
                petId={pet.id}
                petName={pet.name}
                saving={saving}
              />
            )}
          </div>
        </div>

        {due && (
          <div className="fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom))] z-30 border-t-2 border-line bg-snow px-4 py-3 md:hidden print:hidden">
            <Link
              href={checkInHref}
              className={buttonVariants({ size: "lg", className: "w-full" })}
            >
              Check in
            </Link>
          </div>
        )}
        {due && <div aria-hidden className="h-20 md:hidden" />}
      </Page>
    </DoseMarksProvider>
  );
}

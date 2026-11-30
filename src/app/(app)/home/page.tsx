import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LiveRoom } from "@/components/avatar/live-room";
import { ScreenMood } from "@/components/design/screen-mood";
import { ComingUp } from "@/components/home/coming-up";
import { PetMenu } from "@/components/home/pet-menu";
import { PetStage } from "@/components/home/pet-stage";
import { RecoveryCard } from "@/components/home/recovery-card";
import { StreakBadge } from "@/components/design/streak-badge";
import { StatusCard } from "@/components/home/status-card";
import { choosePet } from "@/components/shell/pet-switcher";
import { getViewer } from "@/lib/auth/viewer";
import { getLanguage } from "@/lib/copy/language";
import { getPetRecords, getPets } from "@/lib/data";
import { getChecks, getNewestPhotoUrl } from "@/lib/data/checks";
import { getPetPhotoUrls } from "@/lib/data/pet-photos";
import { activeRecovery, getPetRecovery } from "@/lib/data/recovery";
import { formatAge } from "@/lib/format/dates";
import { greeting, skyAt } from "@/lib/format/time-of-day";
import { homeAction, homeStatus } from "@/lib/home/status";
import { careStreak } from "@/lib/home/streak";
import { todayQuests } from "@/lib/home/today";
import { healingProgress } from "@/lib/recovery/healing";
import { earnedKeepsakes } from "@/lib/recovery/keepsakes";
import { recentCheck } from "@/lib/types/check";

export const metadata: Metadata = { title: "Home" };

/**
 * Home: the pet, big, on its stage, and right under it the one thing
 * that matters now. While a recovery plan runs, that card is the plan
 * (day, next check-in, the care streak, one button); otherwise it's the
 * latest check or a calm day. Then today's doses and the next reminders.
 *
 * Phones stack stage, card and list. Desktop puts the stage on the left
 * as the screen's centre, with the card and list in a side panel; the
 * sidebar lists the pets there, so the pet chip is phones and tablets
 * only.
 */
export default async function HomePage({ searchParams }: PageProps<"/home">) {
  const now = new Date();
  const pets = await getPets();
  const pet = choosePet(pets, (await searchParams).pet);
  if (!pet) redirect("/onboarding");

  const [viewer, recovery, { reminders }, checks, photoUrls, language] =
    await Promise.all([
      getViewer(),
      getPetRecovery(pet.id),
      getPetRecords(pet.id),
      getChecks(pet.id),
      getPetPhotoUrls(pets),
      getLanguage(),
    ]);

  const { plan, checkIns, latestCheckIn, nextCheckIn, medications } =
    activeRecovery(recovery);

  // For the room contract (the Rive scene's wall frame), not drawn yet.
  const newestPhoto = await getNewestPhotoUrl([
    ...checks.map((check) => ({ at: check.createdAt, media: check.media })),
    ...recovery.checkIns.map((item) => ({
      at: item.completedAt ?? item.dueAt,
      media: item.media,
    })),
  ]);
  const other = pets.find((item) => item.id !== pet.id);

  const status = homeStatus({ plan, nextCheckIn, checks }, now);
  const action = homeAction(status, pet.id, now);
  // The check-in is the recovery card's own; the list keeps the doses.
  const doses = todayQuests(
    { medications, doseLogs: recovery.doseLogs, checkIns },
    pet.id,
    now,
  ).filter((quest) => quest.kind === "dose");
  const streak = careStreak({ medications, doseLogs: recovery.doseLogs }, now);
  const upcoming = reminders
    .filter((reminder) => new Date(reminder.dueAt) >= now)
    // While a plan runs, its check-ins and doses are the card's and the
    // dose rows' own, so they aren't listed again as reminders.
    .filter(
      (reminder) =>
        !(
          plan &&
          (reminder.kind === "check_in" || reminder.kind === "medication")
        ),
    )
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));

  const firstName = viewer?.kind === "owner" ? viewer.firstName : null;
  const sky = skyAt(now);
  const petInput = {
    pet,
    activePlan: plan,
    latestCheckIn,
    healing: healingProgress(plan, checkIns, now),
    recentCheck: plan ? null : recentCheck(checks, now),
  };

  const menuPets = pets.map((item) => ({
    id: item.id,
    name: item.name,
    subtitle: `${item.breed} · ${formatAge(item.birthDate, now)}`,
    species: item.species,
    coat: item.traits.coatPrimary,
    photoUrl: photoUrls[item.id],
    traits: { species: item.species, ...item.traits },
  }));

  return (
    <ScreenMood mood="petWorld">
      {/* Phones: the room runs edge to edge and the sheet below rises
          over its floor, rounded, with the one soft shadow. From 768px
          the room is a framed stage and the panel sits beside or below. */}
      <div className="mx-auto grid w-full max-w-[1200px] pb-[calc(7rem+env(safe-area-inset-bottom))] md:gap-6 md:px-8 md:pt-6 lg:py-8 xl:grid-cols-[minmax(0,1fr)_400px] xl:items-start xl:gap-8">
        <LiveRoom
          key={pet.id}
          sky={sky}
          greet="wave"
          moments
          taps
          framePhoto={newestPhoto ?? photoUrls[pet.id] ?? null}
          guest={
            other && {
              id: other.id,
              traits: { species: other.species, ...other.traits },
            }
          }
          keepsakes={earnedKeepsakes(recovery)}
          {...petInput}
        >
          <PetStage
            key={pet.id}
            sky={sky}
            plate={
              // The app greets the owner; the pet never talks. Below
              // 1024px the plate is also the pet switch: the chevron's tap
              // area covers it, so one block holds what a chip and a plate
              // used to. The whole plate gives a little on press.
              <div className="relative flex max-w-full items-center gap-2.5 rounded-2xl bg-snow/90 py-2 pr-2 pl-3.5 transition-transform duration-100 ease-out-strong active:scale-[0.98] lg:pr-3.5 lg:active:scale-100 reduce-motion:transition-none">
                <div className="min-w-0">
                  <p className="type-caption text-muted">
                    {greeting(now, firstName, language)}
                  </p>
                  <h1 className="truncate font-heading text-[22px] leading-tight font-semibold text-ink md:text-[26px] lg:text-[32px]">
                    {pet.name}&apos;s room
                  </h1>
                </div>
                <PetMenu
                  pets={menuPets}
                  currentId={pet.id}
                  path="/home"
                  variant="plate"
                  className="lg:hidden"
                />
              </div>
            }
            topRight={
              <StreakBadge
                days={streak}
                label="in a row with every dose given"
              />
            }
            {...petInput}
            className="aspect-[39/46] md:aspect-[16/10] md:rounded-stage md:border-2 md:border-line xl:sticky xl:top-8 xl:aspect-auto xl:h-[min(calc(100dvh-4rem),760px)] xl:min-h-[520px]"
          />
        </LiveRoom>

        <div className="relative z-10 -mt-7 flex min-w-0 flex-col gap-5 rounded-t-[28px] bg-snow px-4 pt-6 shadow-[0_-8px_24px_rgba(43,40,64,0.08)] md:mt-0 md:gap-6 md:rounded-none md:px-0 md:pt-0 md:shadow-none">
          {status.kind === "recovering" ? (
            <RecoveryCard
              plan={status.plan}
              checkIns={checkIns}
              petId={pet.id}
              action={action}
              now={now}
            />
          ) : (
            <StatusCard
              status={status}
              action={action}
              name={pet.name}
              now={now}
            />
          )}

          <ComingUp
            quests={doses}
            reminders={upcoming}
            petId={pet.id}
            petName={pet.name}
            phoneRows={doses.length > 0 ? 1 : 2}
            now={now}
          />
        </div>
      </div>
    </ScreenMood>
  );
}

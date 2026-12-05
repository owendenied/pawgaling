import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LiveRoom } from "@/components/avatar/live-room";
import { ScreenMood } from "@/components/design/screen-mood";
import { StreakBadge } from "@/components/design/streak-badge";
import { ComingUp } from "@/components/home/coming-up";
import { DailyCheck } from "@/components/home/daily-check";
import { PetStage } from "@/components/home/pet-stage";
import { RecoveryCard } from "@/components/home/recovery-card";
import type { BowlState, KeepsakeLinks } from "@/components/home/room-art";
import { StatusCard } from "@/components/home/status-card";
import { TodayCheckProvider } from "@/components/home/today-check";
import { choosePet } from "@/components/shell/pet-switcher";
import { getViewer } from "@/lib/auth/viewer";
import { getLanguage } from "@/lib/copy/language";
import { getPetRecords, getPets } from "@/lib/data";
import { getChecks } from "@/lib/data/checks";
import { getDailyCheckDays, getTodayDailyCheck } from "@/lib/data/measurements";
import { getPetPhotoUrls } from "@/lib/data/pet-photos";
import { activeRecovery, getPetRecovery } from "@/lib/data/recovery";
import { greeting, skyAt } from "@/lib/format/time-of-day";
import { homeAction, homeStatus } from "@/lib/home/status";
import { careStreak } from "@/lib/home/streak";
import { todayQuests } from "@/lib/home/today";
import { demoPetPhotoUrl } from "@/lib/mock";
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

  const [
    viewer,
    recovery,
    { reminders },
    checks,
    photoUrls,
    language,
    today,
    checkedDays,
  ] = await Promise.all([
    getViewer(),
    getPetRecovery(pet.id),
    getPetRecords(pet.id),
    getChecks(pet.id),
    getPetPhotoUrls(pets),
    getLanguage(),
    getTodayDailyCheck(pet.id, now),
    getDailyCheckDays(pet.id, now),
  ]);

  const { plan, checkIns, latestCheckIn, nextCheckIn, medications } =
    activeRecovery(recovery);

  // The wall shows the pet's profile photo ONLY, never a check or wound
  // photo. Sample pets use stills from their synthetic demo clips.
  const profilePhotoUrl =
    photoUrls[pet.id] ??
    (viewer?.kind === "demo" ? demoPetPhotoUrl(pet.id) : null);
  const other = pets.find((item) => item.id !== pet.id);

  const status = homeStatus({ plan, nextCheckIn, checks }, now);
  const action = homeAction(status, pet.id, now);
  // The check-in is the recovery card's own; the list keeps the doses.
  const doses = todayQuests(
    { medications, doseLogs: recovery.doseLogs, checkIns },
    pet.id,
    now,
  ).filter((quest) => quest.kind === "dose");
  const streak = careStreak(
    { medications, doseLogs: recovery.doseLogs, checkedDays },
    now,
  );
  // On a calm day the daily check takes one of the two rows a phone shows.
  const askToday = status.kind === "calm";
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
  const nowIso = now.toISOString();
  const keepsakes = earnedKeepsakes(recovery);

  // Map today's daily check (or latest check-in during recovery) to the room's food bowl state.
  // Computed inline so this Server Component does not call into the "use client" room-art module.
  const eating = today?.eating ?? latestCheckIn?.answers?.eating;
  const bowl: BowlState =
    eating === "less" ? "half" : eating === "not_eating" ? "untouched" : "full";
  const bowlHref = askToday
    ? "#daily-check"
    : plan
      ? `/recovery?pet=${pet.id}`
      : `/check?pet=${pet.id}`;

  const recoveredPlans = recovery.plans
    .filter((item) => item.status === "recovered")
    .sort((a, b) =>
      (a.endedOn ?? a.startedOn).localeCompare(b.endedOn ?? b.startedOn),
    );
  const firstRecovered = recoveredPlans[0];
  const secondRecovered = recoveredPlans[1] ?? firstRecovered;
  const keepsakeLinks: KeepsakeLinks = {
    medal: {
      href: firstRecovered
        ? `/recovery/galing?pet=${pet.id}&plan=${firstRecovered.id}`
        : `/recovery?pet=${pet.id}`,
      label: firstRecovered
        ? `Recovery medal: ${firstRecovered.title}`
        : "Recovery medal — view recovery",
    },
    star: {
      href: `/recovery?pet=${pet.id}`,
      label: "Care streak star — view recovery plan",
    },
    cup: {
      href: secondRecovered
        ? `/recovery/galing?pet=${pet.id}&plan=${secondRecovered.id}`
        : `/recovery?pet=${pet.id}`,
      label: secondRecovered
        ? `Two-recovery cup: ${secondRecovered.title}`
        : "Two-recovery cup — view recovery",
    },
  };

  const petInput = {
    pet,
    activePlan: plan,
    latestCheckIn,
    healing: healingProgress(plan, checkIns, now),
    recentCheck: plan ? null : recentCheck(checks, now),
    today,
  };

  return (
    <ScreenMood mood="petWorld">
      {/* Today's daily check, shared by its card and the pet. */}
      <TodayCheckProvider key={pet.id} initial={today}>
        {/* The room has no frame: below 1024px it runs from the screen's
          top (behind the top bar) to its sides, with the state card and
          today's list under it; from 1280px it fills the height beside
          them. The top bar (phones) and the sidebar (desktop) switch
          pets, so the title only greets. */}
        <div className="flex flex-col xl:flex-row xl:items-start">
          <LiveRoom
            key={pet.id}
            sky={sky}
            nowIso={nowIso}
            bowl={bowl}
            greet="wave"
            moments
            taps
            framePhoto={profilePhotoUrl}
            guest={
              other && {
                id: other.id,
                traits: { species: other.species, ...other.traits },
              }
            }
            keepsakes={keepsakes}
            {...petInput}
          >
            <PetStage
              key={pet.id}
              sky={sky}
              nowIso={nowIso}
              profilePhotoUrl={profilePhotoUrl}
              bowl={bowl}
              bowlHref={bowlHref}
              keepsakes={keepsakes}
              keepsakeLinks={keepsakeLinks}
              plate={
                // The app greets the owner; the pet never talks. Set on the
                // wall itself; ink-soft, as muted is too faint on the
                // evening wall.
                <div className="min-w-0">
                  <p className="type-caption text-ink-soft">
                    {greeting(now, firstName, language)}
                  </p>
                  <h1 className="truncate font-heading text-[26px] leading-tight font-semibold text-ink md:text-[30px] lg:text-[34px]">
                    {pet.name}&apos;s room
                  </h1>
                </div>
              }
              topRight={
                <StreakBadge
                  days={streak}
                  label="in a row with every dose given"
                />
              }
              {...petInput}
              // Phones: the top bar's 4rem plus a room about as tall as the
              // screen is wide. Tablets: capped so the state card still
              // shows. 1024px+ has no top bar to run behind.
              className="-mt-16 h-[calc(4rem+104vw)] md:h-[min(calc(4rem+62vw),80dvh)] lg:mt-0 lg:h-[min(68dvh,640px)] xl:sticky xl:top-0 xl:h-dvh xl:min-w-0 xl:flex-1"
            />
          </LiveRoom>

          <div className="flex min-w-0 flex-col gap-4 px-3 pt-4 pb-[calc(7rem+env(safe-area-inset-bottom))] md:gap-6 md:px-8 lg:pb-8 xl:w-[464px] xl:shrink-0 xl:pt-8">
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

            {askToday && (
              <DailyCheck
                key={pet.id}
                petId={pet.id}
                name={pet.name}
                saving={viewer?.kind === "owner"}
              />
            )}

            <ComingUp
              quests={doses}
              reminders={upcoming}
              petId={pet.id}
              petName={pet.name}
              phoneRows={(doses.length > 0 ? 1 : 2) - (askToday ? 1 : 0)}
              now={now}
            />
          </div>
        </div>
      </TodayCheckProvider>
    </ScreenMood>
  );
}

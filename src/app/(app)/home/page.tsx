import { ArrowRight, BookOpen } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LiveRoom } from "@/components/avatar/live-room";
import { ScreenMood } from "@/components/design/screen-mood";
import { CarePath, type CarePathNode } from "@/components/home/care-path";
import { ComingUp } from "@/components/home/coming-up";
import { HomePet } from "@/components/home/home-pet";
import { PetMenu } from "@/components/home/pet-menu";
import { StatusCard } from "@/components/home/status-card";
import {
  DuoChestIcon,
  DuoShieldIcon,
  DuoStreakIcon,
} from "@/components/icons/duolingo-icons";
import { choosePet } from "@/components/shell/pet-switcher";
import { buttonVariants } from "@/components/ui/button";
import { getViewer } from "@/lib/auth/viewer";
import { getLanguage } from "@/lib/copy/language";
import { getPetRecords, getPets } from "@/lib/data";
import { getChecks, getNewestPhotoUrl } from "@/lib/data/checks";
import { getPetPhotoUrls } from "@/lib/data/pet-photos";
import { activeRecovery, getPetRecovery } from "@/lib/data/recovery";
import { formatAge, formatDay } from "@/lib/format/dates";
import { greeting, skyAt } from "@/lib/format/time-of-day";
import { homeAction, homeStatus } from "@/lib/home/status";
import { careStreak } from "@/lib/home/streak";
import { todayQuests } from "@/lib/home/today";
import { journalEntries } from "@/lib/journal";
import { healingProgress } from "@/lib/recovery/healing";
import { earnedKeepsakes } from "@/lib/recovery/keepsakes";
import { recentCheck } from "@/lib/types/check";

export const metadata: Metadata = { title: "Home" };

/**
 * Duolingo-inspired Home layout using Pawgaling's brand tokens:
 * - Center column (`max-w-[600px]`): Chunky colored Unit Banner (`ube`) with
 *   `Vet summary` guidebook action, followed by the winding 3D Care Path with
 *   the interactive pet companion standing beside it and a sleek 1-line journal link.
 * - Right rail (`368px` on desktop): Top status strip (Pet Switcher + Care Streak +
 *   Records count), framed Status Card, framed Daily Care Quests card, and micro-footer.
 */
export default async function HomePage({ searchParams }: PageProps<"/home">) {
  const now = new Date();
  const pets = await getPets();
  const pet = choosePet(pets, (await searchParams).pet);
  if (!pet) redirect("/onboarding");

  const [
    viewer,
    recovery,
    { reminders, healthRecords },
    checks,
    photoUrls,
    language,
  ] = await Promise.all([
    getViewer(),
    getPetRecovery(pet.id),
    getPetRecords(pet.id),
    getChecks(pet.id),
    getPetPhotoUrls(pets),
    getLanguage(),
  ]);

  const { plan, checkIns, latestCheckIn, nextCheckIn, medications } =
    activeRecovery(recovery);

  const newestPhoto = await getNewestPhotoUrl([
    ...checks.map((check) => ({ at: check.createdAt, media: check.media })),
    ...recovery.checkIns.map((item) => ({
      at: item.completedAt ?? item.dueAt,
      media: item.media,
    })),
  ]);
  const framePhoto = newestPhoto ?? photoUrls[pet.id] ?? null;

  const other = pets.find((item) => item.id !== pet.id);
  const guest = other && {
    id: other.id,
    traits: { species: other.species, ...other.traits },
  };

  const status = homeStatus({ plan, nextCheckIn, checks }, now);
  const action = homeAction(status, pet.id, now);
  const quests = todayQuests(
    { medications, doseLogs: recovery.doseLogs, checkIns },
    pet.id,
    now,
  );
  const streak = careStreak({ medications, doseLogs: recovery.doseLogs }, now);
  const avatarCheck = plan ? null : recentCheck(checks, now);
  const upcoming = reminders
    .filter((reminder) => new Date(reminder.dueAt) >= now)
    .filter((reminder) => !(plan && reminder.kind === "check_in"))
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));

  const entries = journalEntries(
    {
      checks,
      plans: recovery.plans,
      checkIns: recovery.checkIns,
      healthRecords,
    },
    pet.id,
    language,
  );
  const newestEntry = entries[0] ?? null;

  const firstName = viewer?.kind === "owner" ? viewer.firstName : null;
  const sky = skyAt(now);
  const petInput = {
    pet,
    activePlan: plan,
    latestCheckIn,
    healing: healingProgress(plan, checkIns, now),
    recentCheck: avatarCheck,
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

  const dosesDone =
    quests.length > 0 && quests.every((quest) => quest.done >= quest.total);

  const pathNodes: CarePathNode[] = [
    {
      id: "primary",
      label: action.label,
      caption: plan ? plan.title : `Quick triage for ${pet.name}`,
      href: action.href,
      kind: "primary",
      state: "active",
      badgeText: plan ? "Check in" : "Start",
    },
    {
      id: "recovery",
      label: plan ? "Recovery plan" : "Daily care",
      caption:
        medications.length > 0
          ? `${medications.length} medicine${medications.length === 1 ? "" : "s"} tracked`
          : "Healing timeline & watch-for signs",
      href: `/recovery?pet=${pet.id}`,
      kind: "medicine",
      state: dosesDone ? "done" : "ready",
    },
    {
      id: "records",
      label: "Health records",
      caption: upcoming[0]
        ? `Next: ${upcoming[0].title}`
        : `${healthRecords.length} record${healthRecords.length === 1 ? "" : "s"} saved`,
      href: `/records?pet=${pet.id}`,
      kind: "records",
      state: healthRecords.length > 0 ? "done" : "ready",
    },
    {
      id: "journal",
      label: "Health journal",
      caption: newestEntry
        ? `Updated ${formatDay(newestEntry.at, now)}`
        : "Saved checks & milestones",
      href: `/journal?pet=${pet.id}`,
      kind: "journal",
      state: "ready",
    },
  ];

  const summaryHref = `/summary/${plan?.id ?? pet.id}`;

  return (
    <ScreenMood mood="petWorld">
      <div className="mx-auto w-full max-w-[1056px] px-4 pt-5 pb-[calc(8rem+env(safe-area-inset-bottom))] md:px-6 md:py-8 lg:grid lg:grid-cols-[minmax(0,600px)_368px] lg:items-start lg:gap-12">
        {/* Top utility bar on phones & tablets (course/pet switcher + counters) */}
        <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
          <PetMenu pets={menuPets} currentId={pet.id} path="/home" />
          <div className="flex items-center gap-3">
            <span
              className="inline-flex items-center gap-1 font-heading text-base font-bold text-papaya-ink tabular-nums"
              title="Care streak"
            >
              <DuoStreakIcon className="size-6" />
              {streak}
            </span>
            <span
              className="inline-flex items-center gap-1 font-heading text-base font-bold text-sky-ink tabular-nums"
              title="Health records"
            >
              <DuoShieldIcon className="size-6" />
              {healthRecords.length}
            </span>
          </div>
        </div>

        {/* CENTER COLUMN: Duolingo Unit Banner + Winding Care Path + Companion */}
        <div className="flex min-w-0 flex-col gap-6">
          <section
            aria-labelledby="room-title"
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-b-4 border-ube-edge bg-ube px-5 py-4 text-white"
          >
            <div className="min-w-0">
              <p className="text-xs font-extrabold tracking-[0.08em] text-white/80 uppercase">
                {greeting(now, firstName, language)}
              </p>
              <h1
                id="room-title"
                className="mt-0.5 font-heading text-[24px] leading-tight font-bold text-white sm:text-[26px]"
              >
                {pet.name}&apos;s care path
              </h1>
            </div>
            <Link
              href={summaryHref}
              className="inline-flex h-11 edge items-center gap-2 rounded-xl border-2 border-white/25 bg-ube-edge/40 px-4 text-xs font-extrabold tracking-[0.07em] text-white uppercase outline-hidden [--depth:3px] [--edge:rgba(43,40,64,0.35)] hover:bg-ube-edge/60 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white focus-visible:outline-solid"
            >
              <BookOpen aria-hidden className="size-4" />
              Vet summary
            </Link>
          </section>

          <section
            aria-label={`${pet.name}'s interactive care path`}
            className="relative overflow-hidden rounded-card border-2 border-line bg-snow px-4 py-4"
          >
            <CarePath
              nodes={pathNodes}
              petCompanion={
                <div className="relative flex flex-col items-center">
                  <div className="relative w-44 sm:w-48">
                    <LiveRoom
                      key={pet.id}
                      sky={sky}
                      greet="wave"
                      moments
                      taps
                      framePhoto={framePhoto}
                      guest={guest}
                      keepsakes={earnedKeepsakes(recovery)}
                      {...petInput}
                    >
                      <HomePet key={pet.id} {...petInput} className="w-full" />
                    </LiveRoom>
                  </div>
                  <span
                    aria-hidden
                    className="-mt-3 h-3.5 w-32 rounded-full bg-cloud"
                  />
                  <span className="mt-2 rounded-full border-2 border-line bg-snow px-3 py-0.5 text-xs font-extrabold text-ink-soft">
                    Tap {pet.name} to say hi
                  </span>
                </div>
              }
            />
          </section>

          {/* Sleek 1-line journal link (replaces crowded 3-card scrapbook strip) */}
          <Link
            href={`/journal?pet=${pet.id}`}
            className="flex items-center justify-between gap-3 rounded-2xl border-2 border-line bg-snow px-4 py-3.5 outline-hidden hover:bg-cloud focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:scale-[0.99]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <DuoChestIcon
                open={entries.length > 0}
                className="size-8 shrink-0"
              />
              <div className="min-w-0">
                <p className="truncate font-heading text-[15px] font-bold text-ink">
                  {newestEntry
                    ? `Latest in journal: ${newestEntry.title}`
                    : `${pet.name}'s health journal`}
                </p>
                <p className="text-xs font-semibold text-muted">
                  {newestEntry
                    ? `${formatDay(newestEntry.at, now)} · ${entries.length} total entr${entries.length === 1 ? "y" : "ies"}`
                    : "Symptom checks, recoveries and vaccines appear here"}
                </p>
              </div>
            </div>
            <ArrowRight aria-hidden className="size-5 shrink-0 text-sky-ink" />
          </Link>
        </div>

        {/* RIGHT RAIL (Desktop 368px): Status Bar + Care Status + Daily Quests */}
        <aside className="mt-6 flex flex-col gap-5 lg:mt-0">
          {/* Desktop Duolingo-style top metric strip */}
          <div className="hidden items-center justify-between gap-3 px-1 lg:flex">
            <PetMenu pets={menuPets} currentId={pet.id} path="/home" />
            <div className="flex items-center gap-4">
              <span
                className="inline-flex items-center gap-1.5 font-heading text-[16px] font-bold text-papaya-ink tabular-nums"
                title="Care streak"
              >
                <DuoStreakIcon className="size-7" />
                {streak}
              </span>
              <span
                className="inline-flex items-center gap-1.5 font-heading text-[16px] font-bold text-sky-ink tabular-nums"
                title="Saved records"
              >
                <DuoShieldIcon className="size-7" />
                {healthRecords.length}
              </span>
            </div>
          </div>

          {/* Card 1: Pet Status Card */}
          <StatusCard
            status={status}
            action={action}
            name={pet.name}
            now={now}
            language={language}
          />

          {/* Card 2: Daily Care Quests & Coming Up */}
          <div className="rounded-card border-2 border-line bg-snow p-5">
            <ComingUp
              quests={quests}
              reminders={upcoming}
              petId={pet.id}
              petName={pet.name}
              phoneRows={2}
              now={now}
            />
          </div>

          {/* Phone CTA clear of bottom bar */}
          <div className="md:hidden">
            <Link
              href={action.href}
              className={buttonVariants({ size: "lg", className: "w-full" })}
            >
              {action.label}
            </Link>
          </div>

          {/* Subtle Duolingo right-rail micro-footer */}
          <nav
            aria-label="Quick links"
            className="hidden flex-wrap justify-center gap-x-4 gap-y-1 pt-1 text-[11px] font-extrabold tracking-[0.08em] text-muted uppercase lg:flex"
          >
            <Link href={summaryHref} className="hover:text-ink">
              Vet summary
            </Link>
            <Link
              href={`/records/scan?pet=${pet.id}`}
              className="hover:text-ink"
            >
              Scan card
            </Link>
            <Link href="/settings" className="hover:text-ink">
              Settings
            </Link>
            <Link href="/privacy" className="hover:text-ink">
              Privacy
            </Link>
          </nav>
        </aside>
      </div>
    </ScreenMood>
  );
}

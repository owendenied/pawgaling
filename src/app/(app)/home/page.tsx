import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { ScreenMood } from "@/components/design/screen-mood";
import { StreakBadge } from "@/components/design/streak-badge";
import { ComingUp } from "@/components/home/coming-up";
import { HomePet } from "@/components/home/home-pet";
import { LiveRoom } from "@/components/avatar/live-room";
import { PetMenu } from "@/components/home/pet-menu";
import {
  BanigMat,
  CapizWindow,
  Floor,
  Plant,
  WallPolaroid,
} from "@/components/home/room-art";
import { ScrapbookStrip } from "@/components/home/scrapbook-strip";
import { StatusCard } from "@/components/home/status-card";
import { choosePet } from "@/components/shell/pet-switcher";
import { buttonVariants } from "@/components/ui/button";
import { getViewer } from "@/lib/auth/viewer";
import { getLanguage } from "@/lib/copy/language";
import { getPetRecords, getPets } from "@/lib/data";
import { getChecks, getNewestPhotoUrl } from "@/lib/data/checks";
import { getPetPhotoUrls } from "@/lib/data/pet-photos";
import { activeRecovery, getPetRecovery } from "@/lib/data/recovery";
import { healingProgress } from "@/lib/recovery/healing";
import { earnedKeepsakes } from "@/lib/recovery/keepsakes";
import { BRAND_COLORS } from "@/lib/design/brand-colors";
import { formatAge } from "@/lib/format/dates";
import { greeting, skyAt } from "@/lib/format/time-of-day";
import { homeAction, homeStatus } from "@/lib/home/status";
import { careStreak } from "@/lib/home/streak";
import { todayQuests } from "@/lib/home/today";
import { journalEntries } from "@/lib/journal";
import { recentCheck } from "@/lib/types/check";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Home" };

// The room reaches the top of a phone's screen, so the status bar takes
// the wall's colour here, not the app's white.
export const viewport: Viewport = { themeColor: BRAND_COLORS.wall };

/**
 * Home, the living room: the pet in its room, with Manila's sky in the
 * window, on a white page. The top of the room holds the pet chip and the
 * streak, as Duolingo's top bar holds the course and the flame. On phones
 * the room fills the top and a white sheet rises over the floor with how
 * the pet is doing, today's quests and one main action. From 768px the
 * room is a framed stage with the newest journal entries under it and
 * the panel below, and from 1024px beside it: the status card with its
 * one button, the panel's only card, then today and what's coming up as
 * one plain list. The pet waves once on arrival.
 */
export default async function HomePage({ searchParams }: PageProps<"/home">) {
  const now = new Date();
  const pets = await getPets();
  const pet = choosePet(pets, (await searchParams).pet);
  // A new owner meets their own pet first.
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
  // The frame on the room's wall: the newest photo from a check or a
  // check-in, else the pet's own photo, else (null) a still picture of
  // the pet itself.
  const newestPhoto = await getNewestPhotoUrl([
    ...checks.map((check) => ({ at: check.createdAt, media: check.media })),
    ...recovery.checkIns.map((item) => ({
      at: item.completedAt ?? item.dueAt,
      media: item.media,
    })),
  ]);
  const framePhoto = newestPhoto ?? photoUrls[pet.id] ?? null;
  // The owner's next pet rests on the bed in the background.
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
  // Without a recovery plan, the avatar mirrors the latest check.
  const avatarCheck = plan ? null : recentCheck(checks, now);
  const upcoming = reminders
    .filter((reminder) => new Date(reminder.dueAt) >= now)
    // The status card already says when the next check-in is.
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
  const firstName = viewer?.kind === "owner" ? viewer.firstName : null;
  const coat = pet.traits.coatPrimary;
  const sky = skyAt(now);
  const petInput = {
    pet,
    activePlan: plan,
    latestCheckIn,
    healing: healingProgress(plan, checkIns, now),
    recentCheck: avatarCheck,
  };

  return (
    <ScreenMood mood="petWorld">
      <div className="md:flex md:flex-col md:gap-6 md:p-6 lg:flex-row lg:items-start lg:p-8">
        {/*
         * The room. On phones everything is placed as a share of a
         * 390 × 406 scene (--scene-w wide): the screen's width, but
         * narrower on a shorter phone, so the room stays about the top half
         * and the sheet keeps room for its news. From 768px it's a framed
         * stage whose furniture is sized by the stage's own width (cqw),
         * with the newest journal entries under it.
         */}
        <div className="flex flex-col md:min-w-0 md:gap-7 lg:flex-[3_1_380px]">
          <section
            aria-labelledby="room-title"
            className={cn(
              "@container relative [--scene-w:min(100vw,480px,max(260px,calc((100svh-540px)*0.9606)))]",
              // The drawn room is a framed wall-coloured stage.
              "overflow-hidden bg-wall md:aspect-[81/80] md:rounded-stage",
            )}
          >
            {/* The pet chip and the streak, then whose room this is. From
              1024px the sidebar holds the pets, so the title moves up
              beside the streak. */}
            <header
              className={cn(
                "relative z-10 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 pt-3.5",
                "md:absolute md:inset-x-[4.6cqw] md:top-[4cqw] md:p-0",
              )}
            >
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
                className="col-start-1 row-start-1 justify-self-start lg:hidden"
              />
              <StreakBadge
                days={streak}
                label="in a row with every dose given"
                className="col-start-2 row-start-1"
              />
              {/* A nameplate on the wall, so the greeting and title
                read on the room at every time of day (the night wall is
                too dark for muted text). */}
              <div className="col-span-2 col-start-1 row-start-2 mt-3 w-fit max-w-full min-w-0 rounded-2xl bg-snow/85 px-3 py-1.5 lg:col-span-1 lg:row-start-1 lg:mt-0">
                <p className="type-caption text-muted">
                  {greeting(now, firstName, language)}
                </p>
                <h1
                  id="room-title"
                  className="type-title text-ink md:text-[clamp(26px,5.6cqw,40px)]"
                >
                  {pet.name}&apos;s room
                </h1>
              </div>
            </header>

            {/* The 3D living room with the pet in it, where the browser can
              draw it; the drawn room below shows until it's ready, and
              stays where it can't. */}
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
              {/* The floor spans the whole width, wider than the scene on a
              large or short phone, at the scene's floor height. */}
              <Floor className="absolute inset-x-0 bottom-0 h-[calc(var(--scene-w)*0.3591)] w-full md:h-[32.4cqw]" />
              <div className="relative mx-auto aspect-[390/406] w-(--scene-w) md:absolute md:inset-0 md:aspect-auto md:w-auto">
                {/* The wall: on phones its parts are placed in the scene; from
                768px they stand on the floor, in a box as tall as the wall
                of an 81:80 stage. */}
                <div className="contents md:absolute md:inset-x-0 md:bottom-[32.4cqw] md:block md:h-[66.37cqw]">
                  <CapizWindow
                    sky={sky}
                    className="absolute top-[2.5%] left-[7.7%] w-[50.3%] md:top-[19.4cqw] md:left-[7cqw] md:w-[41.7cqw]"
                  />
                  <div className="absolute top-[6.9%] left-[64.6%] flex w-[24.6%] gap-[2.2cqw] md:top-[20.4cqw] md:right-[9cqw] md:left-auto md:w-auto">
                    <WallPolaroid
                      coat={coat}
                      caption="Day one"
                      className="w-full rotate-[4deg] md:w-[16cqw] md:-rotate-[5deg]"
                    />
                    <WallPolaroid
                      coat={coat}
                      caption={pet.name}
                      scene="sky"
                      className="hidden w-[16cqw] translate-y-[3.7cqw] rotate-[4deg] md:block"
                    />
                  </div>
                </div>
                <Plant className="absolute top-[43.3%] left-[76.9%] w-[15.9%] md:hidden" />
                <BanigMat className="absolute top-[78.3%] left-[5.9%] w-[84.6%] md:top-auto md:bottom-[5.2cqw] md:left-1/2 md:w-[77.2cqw] md:-translate-x-1/2" />
                <HomePet
                  key={pet.id}
                  {...petInput}
                  className="absolute top-[39.4%] left-[16.9%] w-[60.5%] md:top-auto md:bottom-[9.3cqw] md:left-1/2 md:w-[53.7cqw] md:-translate-x-[56%]"
                />
              </div>
            </LiveRoom>
          </section>
          <ScrapbookStrip
            entries={entries}
            petId={pet.id}
            petName={pet.name}
            now={now}
          />
        </div>

        {/*
         * On phones, the white sheet over the floor, set off by a 2px line
         * rather than a shadow; from 768px, the panel below the stage, and
         * from 1024px beside it. It doesn't animate in: Home is opened all
         * day, and switching places never moves.
         */}
        <div className="relative z-10 -mt-7 flex flex-col gap-3 rounded-t-stage border-t-2 border-line bg-snow px-5 pt-6 md:mt-0 md:gap-7 md:rounded-none md:border-0 md:bg-transparent md:p-0 lg:max-w-[440px] lg:min-w-0 lg:flex-[2_1_320px]">
          <StatusCard
            status={status}
            action={action}
            name={pet.name}
            now={now}
            language={language}
          />
          <ComingUp
            quests={quests}
            reminders={upcoming}
            petId={pet.id}
            petName={pet.name}
            // A phone's sheet stays short above its button: on a calm day
            // the next reminder; otherwise the news and today's quests.
            phoneRows={status.kind === "calm" ? 1 : 0}
            now={now}
          />
          {/*
           * The phone's one main action. It floats above the bottom bar if
           * the sheet runs past the screen, except on a phone under 760px
           * tall, where it follows the sheet instead, so it never covers
           * the news; Check is always in the nav. It sits 20px clear of
           * the raised Check, so two ube buttons never touch.
           */}
          <div className="sticky bottom-0 -mx-5 -mt-2 bg-snow px-5 pt-2 pb-[calc(7.5rem+env(safe-area-inset-bottom))] md:hidden [@media(max-height:759px)]:static">
            {status.kind === "calm" && (
              <p className="mb-2 text-center type-body">Something seems off?</p>
            )}
            <Link
              href={action.href}
              className={buttonVariants({ size: "lg", className: "w-full" })}
            >
              {action.label}
            </Link>
          </div>
        </div>
      </div>
    </ScreenMood>
  );
}

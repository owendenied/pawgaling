import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LivePetAvatar } from "@/components/avatar/live-pet-avatar";
import { RIVE_SPECIES } from "@/components/avatar/rive-file";
import { ScreenMood } from "@/components/design/screen-mood";
import { PetMenu } from "@/components/home/pet-menu";
import {
  BanigMat,
  CapizWindow,
  Floor,
  Plant,
  WallPolaroid,
} from "@/components/home/room-art";
import { ScrapbookStrip } from "@/components/home/scrapbook-strip";
import { ComingUp } from "@/components/home/coming-up";
import { StatusCard } from "@/components/home/status-card";
import { choosePet } from "@/components/shell/pet-switcher";
import { buttonVariants } from "@/components/ui/button";
import { getViewer } from "@/lib/auth/viewer";
import { getPetRecords, getPets } from "@/lib/data";
import { getChecks } from "@/lib/data/checks";
import { activeRecovery, getPetRecovery } from "@/lib/data/recovery";
import { formatAge } from "@/lib/format/dates";
import { greeting, manilaDayAndTime, skyAt } from "@/lib/format/time-of-day";
import {
  checkedOn,
  homeActions,
  homeStatus,
  type HomeStatus,
} from "@/lib/home/status";
import { journalEntries } from "@/lib/journal";
import { recentCheck } from "@/lib/types/check";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Home" };

/*
 * The chip under the room's title: a few words and a dot. The dot never
 * stands for an urgency (that's the badge's job, on the status card,
 * with its exact label): calamansi on a calm day, ube when there's news.
 */
function chipFor(
  status: HomeStatus,
  now: Date,
): { label: string; dot: string } {
  if (status.kind === "recovering")
    return { label: "Recovering", dot: "bg-ube" };
  if (status.kind === "check") {
    return {
      label: `Checked ${checkedOn(status.check.createdAt, now)}`,
      dot: "bg-ube",
    };
  }
  return { label: "Feeling good", dot: "bg-calamansi" };
}

/**
 * Home, the living room: the pet in its room, with Manila's sky in the
 * window. On phones the room fills the top and a paper sheet rises over
 * the floor with the news or what's next, and one main action. From
 * 768px the room is a stage with the panel below it, and from 1024px
 * beside it, as tall as the panel: how the pet is doing, what's coming
 * up and the newest scrapbook pages.
 */
export default async function HomePage({ searchParams }: PageProps<"/home">) {
  const now = new Date();
  const pets = await getPets();
  const pet = choosePet(pets, (await searchParams).pet);
  // A new owner meets their own pet first.
  if (!pet) redirect("/onboarding");
  const [viewer, recovery, { reminders, healthRecords }, checks] =
    await Promise.all([
      getViewer(),
      getPetRecovery(pet.id),
      getPetRecords(pet.id),
      getChecks(pet.id),
    ]);

  const { plan, latestCheckIn, nextCheckIn } = activeRecovery(recovery);
  const status = homeStatus({ plan, nextCheckIn, checks }, now);
  const actions = homeActions(status, pet.id, now);
  const chip = chipFor(status, now);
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
  );
  const firstName = viewer?.kind === "owner" ? viewer.firstName : null;
  const coat = pet.traits.coatPrimary;
  const backyardPreview =
    viewer?.kind === "demo" && RIVE_SPECIES.includes(pet.species);

  return (
    <ScreenMood mood="petWorld" className="md:bg-room">
      <div className="md:flex md:flex-col md:gap-6 md:p-7 lg:flex-row lg:items-stretch">
        {/*
         * The room. On phones everything is placed as a share of a
         * 390 × 406 scene (--scene-w wide): the screen's width, but
         * narrower on a shorter phone, so the room stays about the top half
         * and the sheet keeps room for its button. From 768px it's a stage
         * whose furniture is sized by the stage's own width (cqw), so it
         * scales the same way beside the panel. From 1024px it stretches to
         * the panel's height, up to the screen's, and stays pinned while a
         * longer panel scrolls, so the pet stays in view and there's no empty
         * band beside the panel; never below the room's own 81:80 shape.
         * The window and the photos stand on the floor, so a taller stage
         * only adds wall above them. (60vw − 234px is the stage's width
         * beside the sidebar and the panel.)
         */}
        <section
          aria-labelledby="room-title"
          className={cn(
            "@container relative overflow-hidden bg-wall [--scene-w:min(100vw,480px,max(260px,calc((100svh-500px)*0.9606)))] md:min-w-0 md:rounded-4xl lg:sticky lg:top-7 lg:max-h-[max(calc(100svh-3.5rem),calc((60vw-234px)*0.9877))] lg:flex-[3_1_380px]",
            backyardPreview ? "lg:self-start" : "md:aspect-[81/80]",
          )}
        >
          {/* The title, the status chip and the pet button. The chip sits under
              the title on phones and beside it from 768px, clear of the pet. */}
          <header className="relative z-10 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 px-[22px] pt-[18px] md:absolute md:inset-x-[4.6cqw] md:top-[4cqw] md:grid-cols-[minmax(0,1fr)_auto_auto] md:p-0 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-muted md:font-bold">
                {greeting(now, firstName)}
                {/* The day and time, where the stage is wide enough to keep
                    the greeting on one line beside the chip. */}
                <span className="hidden @[600px]:inline">
                  {" · "}
                  {manilaDayAndTime(now)}
                </span>
              </p>
              <h1
                id="room-title"
                className="mt-0.5 text-[28px] leading-[1.1] md:mt-1 md:text-[clamp(24px,6.5cqw,42px)] md:leading-[1.05]"
              >
                {pet.name}&apos;s room
              </h1>
            </div>
            <p className="col-start-1 row-start-2 mt-1.5 flex w-fit items-center gap-2 rounded-full bg-paper px-3 py-1 text-sm font-bold whitespace-nowrap shadow-chip md:col-start-2 md:row-start-1 md:mt-0 md:self-center @[520px]:gap-2.5 @[520px]:px-4 @[520px]:py-2.5 @[520px]:text-[15px] @[520px]:font-extrabold">
              <span
                aria-hidden
                className={cn(
                  "size-2.5 rounded-full @[520px]:size-[11px]",
                  chip.dot,
                )}
              />
              {chip.label}
            </p>
            <PetMenu
              pets={pets.map((item) => ({
                id: item.id,
                name: item.name,
                subtitle: `${item.breed} · ${formatAge(item.birthDate, now)}`,
                coat: item.traits.coatPrimary,
              }))}
              currentId={pet.id}
              className="col-start-2 row-start-1 md:col-start-3 lg:hidden"
            />
          </header>

          {backyardPreview ? (
            <LivePetAvatar
              key={pet.id}
              pet={pet}
              activePlan={plan}
              latestCheckIn={latestCheckIn}
              recentCheck={avatarCheck}
              sky={skyAt(now)}
              className="mx-auto mt-4 mb-6 aspect-[39/44] w-(--scene-w) md:mt-[19cqw] md:mb-[4.6cqw] md:aspect-[20/13] md:w-[90.8%]"
            />
          ) : (
            <>
              {/* The floor spans the whole width, wider than the scene on a
              large or short phone, at the scene's floor height. */}
              <Floor className="absolute inset-x-0 bottom-0 h-[calc(var(--scene-w)*0.3591)] w-full md:h-[32.4cqw]" />
              <div className="relative mx-auto aspect-[390/406] w-(--scene-w) md:absolute md:inset-0 md:aspect-auto md:w-auto">
                {/* The wall: on phones its parts are placed in the scene; from
                768px they stand on the floor, in a box as tall as the wall
                of an 81:80 stage. */}
                <div className="contents md:absolute md:inset-x-0 md:bottom-[32.4cqw] md:block md:h-[66.37cqw]">
                  <CapizWindow
                    sky={skyAt(now)}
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
                <LivePetAvatar
                  pet={pet}
                  activePlan={plan}
                  latestCheckIn={latestCheckIn}
                  recentCheck={avatarCheck}
                  className="absolute top-[39.4%] left-[16.9%] w-[60.5%] md:top-auto md:bottom-[9.3cqw] md:left-1/2 md:w-[53.7cqw] md:-translate-x-[56%]"
                />
              </div>
            </>
          )}
        </section>

        {/*
         * On phones, the paper sheet rising over the floor; from 768px,
         * the panel below the stage, and from 1024px beside it.
         */}
        <div className="relative z-10 -mt-[22px] flex animate-sheet-rise flex-col gap-3.5 rounded-t-sheet bg-paper px-5 pt-3 shadow-sheet md:mt-0 md:animate-none md:gap-[18px] md:rounded-none md:bg-transparent md:p-0 md:shadow-none lg:min-w-0 lg:flex-[2_1_300px] reduce-motion:animate-fade-in">
          <div
            aria-hidden
            className="mx-auto h-[5px] w-10 rounded-full bg-line md:hidden"
          />
          <StatusCard
            status={status}
            actions={actions}
            name={pet.name}
            now={now}
          />
          <ComingUp
            reminders={upcoming}
            petId={pet.id}
            // A phone's sheet holds one thing above its button, so nothing
            // peeks out from under it: the news, or on a calm day the next
            // reminder. The rest is a tap away.
            phoneRows={status.kind === "calm" ? 1 : 0}
            now={now}
          />
          <ScrapbookStrip
            entries={entries}
            coat={coat}
            petId={pet.id}
            now={now}
          />
          {/*
           * The phone's one main action. It floats above the bottom bar and
           * its raised Check if the sheet runs past the screen, except on a
           * phone under 760px tall, where it follows the sheet instead, so it
           * never covers part of the news; it's a short scroll away there,
           * and Check is always in the nav.
           */}
          <div className="sticky bottom-0 -mx-5 bg-paper px-5 pt-2 pb-[calc(7rem+env(safe-area-inset-bottom))] md:hidden [@media(max-height:759px)]:static">
            <Link
              href={actions.primary.href}
              className={buttonVariants({ size: "lg", className: "w-full" })}
            >
              {status.kind === "calm"
                ? "Something seems off? Start a check"
                : actions.primary.label}
            </Link>
          </div>
        </div>
      </div>
    </ScreenMood>
  );
}

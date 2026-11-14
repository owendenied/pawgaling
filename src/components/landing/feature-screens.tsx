"use client";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import { AVATAR_MOODS, type PetAvatarTraits } from "@/components/avatar/types";
import { Trophy } from "@/components/design/reward-art";
import { SpeechBubble } from "@/components/design/speech-bubble";
import { StreakBadge } from "@/components/design/streak-badge";
import { BanigMat } from "@/components/home/room-art";
import { CalendarIcon, CheckPlaceIcon } from "@/components/icons/place-icons";
import { Button } from "@/components/ui/button";
import { OptionCard, Tick } from "@/components/ui/option-card";
import { Progress } from "@/components/ui/progress";
import { Row, RowGroup } from "@/components/ui/row";
import { cn } from "@/lib/utils";

/*
 * The screens inside the landing page's phone frames, built from the real
 * components. They sit in an inert frame, so nothing here can be pressed;
 * the handlers only satisfy the components' props. A client file because
 * those props are functions.
 */

const noop = () => {};

/** "Meet your pet": the pet made from a photo, saying hello. */
export function MeetScreen({ pet }: { pet: PetAvatarTraits }) {
  return (
    <div className="flex h-full flex-col">
      <SpeechBubble tail="bottom" className="ml-2">
        Hi! I&apos;m Mingming.
      </SpeechBubble>
      <div className="relative mt-4 flex-1 overflow-hidden rounded-card bg-wall-light">
        <BanigMat className="absolute bottom-5 left-1/2 w-[92%] -translate-x-1/2" />
        <PetAvatar
          {...pet}
          health={100}
          energy={90}
          mood={AVATAR_MOODS.happy}
          bandage={0}
          examined={false}
          aria-label="Mingming, a sample Puspin"
          className="absolute bottom-7 left-1/2 w-[86%] -translate-x-1/2"
        />
      </div>
      <Button size="lg" className="mt-5 w-full">
        That&apos;s her!
      </Button>
    </div>
  );
}

const SIGNS = ["Not eating", "Limping", "Scratching a lot"];

/** "Check together": one question of the check, as the flow asks it. */
export function CheckScreen() {
  return (
    <div className="flex h-full flex-col">
      <Progress value={2} max={4} label="Check progress" />
      <p className="mt-6 font-heading text-[23px] leading-tight font-semibold text-ink">
        What did you notice?
      </p>
      <div className="mt-4 flex flex-col gap-3">
        {SIGNS.map((sign, index) => (
          <OptionCard
            key={sign}
            name="landing-sign"
            checked={index === 0}
            onChange={noop}
            label={sign}
          />
        ))}
      </div>
      <Button size="lg" className="mt-auto w-full">
        Continue
      </Button>
    </div>
  );
}

// The path's zigzag, in px from the centre line.
const OFFSETS = [-36, 18, 36, -18];

/** "Get better together": the recovery path, a streak and a reminder. */
export function PathScreen() {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between">
        <p className="font-heading text-[19px] font-semibold text-ink">
          Day 3 of 7
        </p>
        <StreakBadge days={3} label="days of check-ins" />
      </div>
      <ol className="mt-5 flex flex-1 flex-col items-center justify-around">
        {OFFSETS.map((offset, index) => (
          <li key={offset} style={{ transform: `translateX(${offset}px)` }}>
            <PathDot state={index < 2 ? "done" : index === 2 ? "now" : "end"} />
          </li>
        ))}
      </ol>
      <RowGroup className="mt-4">
        <Row
          icon={<CalendarIcon />}
          tone="sky"
          label="Deworming"
          caption="Due Saturday"
        />
      </RowGroup>
    </div>
  );
}

/** A round path node on its 6px edge: done, the current one, or the trophy. */
function PathDot({ state }: { state: "done" | "now" | "end" }) {
  return (
    <span
      className={cn(
        "flex size-12 edge items-center justify-center rounded-full depth-3",
        state === "done" &&
          "bg-calamansi text-ink [--edge:var(--color-calamansi-edge)]",
        // The current node floats: the one loop outside the pet.
        state === "now" &&
          "animate-float bg-ube text-white [--edge:var(--color-ube-edge)] reduce-motion:animate-none",
        state === "end" &&
          "border-2 border-line bg-cloud [--edge:var(--color-line-edge)]",
      )}
    >
      {state === "done" && <Tick className="size-6" />}
      {state === "now" && <CheckPlaceIcon className="size-6" />}
      {state === "end" && <Trophy className="size-8" />}
    </span>
  );
}

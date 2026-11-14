"use client";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import { AVATAR_MOODS, type PetAvatarTraits } from "@/components/avatar/types";
import { SpeechBubble } from "@/components/design/speech-bubble";
import { StreakBadge } from "@/components/design/streak-badge";
import { BanigMat } from "@/components/home/room-art";
import { CalendarIcon } from "@/components/icons/place-icons";
import { PetPhoto } from "@/components/pets/pet-photo";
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

// Where each stop sits along the little track, as a share of its length.
const STOPS = [
  { at: 0, day: "Day 1", note: "Start", look: "done" },
  { at: 0.36, day: "Day 2", note: "Better", look: "better" },
  { at: 1, day: "Day 4", note: "Next", look: "next" },
] as const;
const TODAY = 0.68;
const WEEK = ["given", "given", "today", "ahead", "ahead", "ahead", "ahead"];

/**
 * "Get better together": day 3 of a recovery on the healing timeline,
 * with the pet standing at today, this week's doses, a streak and a
 * reminder. Drawn small for the phone frame, in the timeline's own look.
 */
export function TimelineScreen() {
  const along = (share: number) => ({
    left: `calc(14px + (100% - 58px) * ${share})`,
  });
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between">
        <p className="font-heading text-[19px] font-semibold text-ink tabular-nums">
          Day 3 of 4
        </p>
        <StreakBadge days={3} label="days of doses given" />
      </div>

      <div className="relative mt-4 h-[136px]">
        <div className="absolute top-[70px] right-[44px] left-[14px] h-2">
          <svg className="absolute top-0 left-0 h-2 w-[calc(100%_+_14px)] overflow-visible">
            <line
              x1="4"
              y1="4"
              x2="100%"
              y2="4"
              stroke="var(--color-line-edge)"
              strokeWidth={5}
              strokeLinecap="round"
              strokeDasharray="0.1 11"
            />
          </svg>
          <div className="absolute inset-0 overflow-hidden rounded-full">
            <div
              className="size-full rounded-full bg-calamansi"
              style={{ translate: `${(TODAY - 1) * 100}% 0` }}
            />
          </div>
        </div>

        <div
          className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
          style={along(TODAY)}
        >
          <span className="text-[13px] leading-5 font-extrabold text-ink">
            Today
          </span>
          <PetPhoto
            species="dog"
            coat="#C68642"
            size={36}
            className="border-ink"
          />
          <span className="h-3.5 w-0.5 rounded-full bg-ink" />
        </div>

        {STOPS.map((stop) => (
          <div
            key={stop.day}
            className={cn(
              "absolute top-[60px] flex w-14 flex-col",
              stop.at === 0
                ? "-translate-x-[14px] items-start"
                : "-translate-x-1/2 items-center",
            )}
            style={along(stop.at)}
          >
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-full",
                stop.look === "next"
                  ? "bg-ube shadow-[0_0_0_4px_var(--color-ube-tint)]"
                  : "bg-calamansi text-ink shadow-[0_0_0_3px_var(--color-snow)]",
              )}
            >
              {stop.look === "done" && (
                <span className="size-2.5 rounded-full bg-ink" />
              )}
              {stop.look === "better" && (
                <svg
                  viewBox="0 0 24 24"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 19V5m-6 6 6-6 6 6" />
                </svg>
              )}
              {stop.look === "next" && (
                <span className="size-2.5 rounded-full bg-white" />
              )}
            </span>
            <span className="mt-2 font-heading text-[14px] leading-tight font-semibold whitespace-nowrap text-ink tabular-nums">
              {stop.day}
            </span>
            <span
              className={cn(
                "text-[12px] leading-tight font-semibold",
                stop.look === "better"
                  ? "text-calamansi-ink"
                  : stop.look === "next"
                    ? "text-ube-ink"
                    : "text-muted",
              )}
            >
              {stop.note}
            </span>
          </div>
        ))}
        {/* The end of the track: all better. */}
        <span className="absolute top-[60px] right-0 flex size-7 items-center justify-center rounded-full border-2 border-mango bg-mango-tint text-mango-ink">
          <svg
            viewBox="0 0 24 24"
            className="size-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M6 21V4" />
            <path d="M6 4.5h11l-2.5 4 2.5 4H6" fill="currentColor" />
          </svg>
        </span>
      </div>

      {/* This week's doses, one dot a day. */}
      <div className="mt-1 grid grid-cols-7 justify-items-center gap-y-1.5">
        {["M", "T", "W", "T", "F", "S", "S"].map((letter, index) => (
          <span
            key={index}
            className={cn(
              "flex size-6 items-center justify-center rounded-full type-eyebrow",
              WEEK[index] === "today"
                ? "bg-ube-tint text-ube-ink"
                : "text-muted",
            )}
          >
            {letter}
          </span>
        ))}
        {WEEK.map((state, index) => (
          <span key={index} className="flex size-7 items-center justify-center">
            {state === "given" && (
              <span className="flex size-6 items-center justify-center rounded-full bg-calamansi text-ink">
                <Tick className="size-3" />
              </span>
            )}
            {state === "today" && (
              <span className="size-7 rounded-full border-2 border-ube bg-snow shadow-[0_2px_0_var(--color-ube)]" />
            )}
            {state === "ahead" && (
              <span className="size-2.5 rounded-full bg-line-edge" />
            )}
          </span>
        ))}
      </div>

      <RowGroup className="mt-auto">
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

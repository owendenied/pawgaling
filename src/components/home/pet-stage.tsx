"use client";

import {
  AnimatePresence,
  motion,
  useAnimationControls,
  useReducedMotionConfig,
} from "motion/react";
import { useRef, useState, type ReactNode } from "react";

import type { PetStateInput } from "@/components/avatar/use-pet-state";
import { useMoodTransition } from "@/components/design/screen-mood";
import { useSound } from "@/components/design/use-sound";
import type { Sky } from "@/lib/format/time-of-day";
import { cn } from "@/lib/utils";

import { HomePet } from "./home-pet";
import { BanigMat, CapizWindow, Floor, Plant, WallPolaroid } from "./room-art";

// Every third tap the pet jumps for joy instead of a small hop.
const CHEER_EVERY = 3;

/** A small drawn heart, in the place icons' rounded style. */
function Heart({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      focusable="false"
      className={className}
    >
      <path
        d="M12 20.5s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.9c0 5.6-7.5 10-7.5 10z"
        className="fill-ube"
      />
      <path
        d="M8.2 9.6a2 2 0 0 1 1.9-1.4"
        fill="none"
        className="stroke-white"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.6"
      />
    </svg>
  );
}

/**
 * Home's stage: the pet's own room, drawn flat from the room pieces (a
 * capiz window whose sky follows Manila time, the floor, a banig mat to
 * stand on, a plant and a polaroid on the wall), sized by the stage's own
 * width so it reads the same on a phone and on desktop.
 *
 * The pet never talks. A tap answers at once with its body: it crouches
 * on press and hops when released (up in 160ms easing out, down in 120ms
 * accelerating, then a quick settle), a drawn ube heart rises and fades
 * on its own layer, and every third tap it jumps for joy. With reduced
 * motion it doesn't hop and the hearts only fade. The greeting belongs
 * to the app, on the plate.
 *
 * `plate` (the greeting and the room's name, which is also the pet
 * switch on phones) and `topRight` (the araw streak) sit over the room.
 */
export function PetStage({
  sky,
  plate,
  topRight,
  className,
  ...input
}: PetStateInput & {
  sky: Sky;
  /** The greeting and the room's title, on a snow plate. */
  plate?: ReactNode;
  topRight?: ReactNode;
  className?: string;
}) {
  const name = input.pet.name;
  const reduce = useReducedMotionConfig() ?? false;
  const body = useAnimationControls();
  const settle = useMoodTransition("snappy");
  const taps = useRef(0);
  const petButton = useRef<HTMLButtonElement>(null);
  const [cheer, setCheer] = useState(0);
  const [hearts, setHearts] = useState<{ key: number; side: number }[]>([]);
  const play = useSound();

  // The Rive pet answers the pointer inside its own scene (a poke hop, a
  // head pat, walking where the floor is clicked), so the drawn pet's hop
  // and squash would only fight it.
  const riveDraws = () =>
    petButton.current?.querySelector('[data-renderer="rive"]') != null;

  async function pet(byPointer: boolean) {
    taps.current += 1;
    const tap = taps.current;
    // Each heart keeps the side it was born on, so removing an old one
    // never moves the others mid-flight.
    setHearts((current) => [
      ...current.slice(-3),
      { key: Date.now(), side: tap % 2 },
    ]);
    // A tap or click already reached the Rive scene; a key press didn't.
    if (riveDraws() && byPointer) {
      play("tap");
      return;
    }
    play(tap % CHEER_EVERY === 0 ? "cheer" : "tap");
    if (tap % CHEER_EVERY === 0) {
      // The jump is the avatar's own; the body settles back onto the mat.
      void body.start({ y: 0, scaleX: 1, scaleY: 1, transition: settle });
      setCheer((count) => count + 1);
      return;
    }
    if (reduce || riveDraws()) {
      void body.start({
        y: 0,
        scaleX: 1,
        scaleY: 1,
        transition: { duration: 0 },
      });
      return;
    }
    // A hop with gravity, under half a second: up fast and easing out,
    // down accelerating, a small squash on landing, then a quick settle.
    // A newer tap takes over; a stale chain stops instead of leaving the
    // pet in the air.
    const still = () => taps.current === tap;
    await body.start({
      y: -22,
      scaleX: 0.97,
      scaleY: 1.04,
      transition: { duration: 0.16, ease: [0.23, 1, 0.32, 1] },
    });
    if (!still()) return;
    await body.start({
      y: 0,
      scaleX: 1.04,
      scaleY: 0.95,
      transition: { duration: 0.12, ease: [0.55, 0, 1, 0.45] },
    });
    if (!still()) return;
    await body.start({ scaleX: 1, scaleY: 1, transition: settle });
  }

  return (
    <section
      aria-label={`${name}'s room`}
      // The Rive pet takes pointer events from anywhere in its room.
      data-pet-room
      className={cn(
        "@container relative isolate overflow-hidden bg-wall-light",
        className,
      )}
    >
      {/* The room. Decoration only: the plate names the place. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <CapizWindow
          sky={sky}
          className="absolute top-[24cqw] left-[8cqw] w-[30cqw] max-w-[260px] md:top-[max(6rem,15cqw)] md:w-[20cqw] xl:w-[34cqw]"
        />
        <WallPolaroid
          coat={input.pet.traits.coatPrimary}
          caption={name}
          scene="portrait"
          className="absolute top-[27cqw] right-[10cqw] w-[17cqw] max-w-[130px] rotate-[5deg] md:top-[max(7rem,17cqw)] md:w-[13cqw] xl:w-[17cqw] [&_p]:text-[clamp(12px,2.2cqw,14px)]"
        />
        <Plant className="absolute right-[5cqw] bottom-[21cqw] w-[11cqw] max-w-[84px] md:bottom-[15cqw] md:w-[8cqw] xl:bottom-[21cqw] xl:w-[11cqw]" />
        <Floor className="absolute inset-x-0 bottom-0 h-[26cqw] w-full md:h-[19cqw] xl:h-[26cqw]" />
        <BanigMat className="absolute bottom-[4cqw] left-1/2 w-[70cqw] max-w-[540px] -translate-x-1/2 md:bottom-[3cqw] md:w-[52cqw] xl:bottom-[4cqw] xl:w-[70cqw]" />
      </div>

      <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-3 md:p-4">
        <div className="min-w-0">{plate}</div>
        {topRight && <div className="shrink-0">{topRight}</div>}
      </div>

      <div className="absolute inset-x-0 bottom-[6cqw] flex justify-center md:bottom-[4cqw] xl:bottom-[6cqw]">
        <motion.button
          ref={petButton}
          type="button"
          // detail is 0 when a key pressed the button.
          onClick={(event) => void pet(event.detail > 0)}
          onPointerDown={() => {
            // Anticipation: a quick crouch before the hop.
            if (!reduce && !riveDraws()) {
              void body.start({
                scaleX: 1.04,
                scaleY: 0.95,
                transition: { duration: 0.08, ease: [0.23, 1, 0.32, 1] },
              });
            }
          }}
          animate={body}
          aria-label={`Pet ${name}`}
          className="relative w-[50cqw] max-w-[420px] origin-bottom cursor-pointer rounded-[40%] outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid md:w-[30cqw] xl:w-[50cqw]"
        >
          <HomePet {...input} cheer={cheer} className="w-full" />
        </motion.button>
        {/* Hearts rise over the pet and fade: a reaction, never words.
            Their own layer, so they don't squash and hop with the body. */}
        <div
          aria-hidden
          className="pointer-events-none absolute bottom-[22cqw] left-1/2 h-[12cqw] w-[40cqw] -translate-x-1/2 md:bottom-[14cqw] md:h-[8cqw] md:w-[26cqw] xl:bottom-[22cqw] xl:h-[12cqw] xl:w-[40cqw]"
        >
          <AnimatePresence>
            {hearts.map(({ key, side }) => (
              <motion.span
                key={key}
                initial={{ opacity: 0, y: 0, scale: 0.6 }}
                animate={{
                  opacity: [0, 1, 0],
                  y: reduce ? 0 : -56,
                  scale: 1,
                }}
                transition={{ duration: 0.75, ease: [0.23, 1, 0.32, 1] }}
                onAnimationComplete={() =>
                  setHearts((current) =>
                    current.filter((item) => item.key !== key),
                  )
                }
                className="absolute bottom-0 w-[11cqw] max-w-[60px] md:w-[7cqw] xl:w-[11cqw]"
                style={{ left: side === 0 ? "18%" : "56%" }}
              >
                <Heart className="w-full" />
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

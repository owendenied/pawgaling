"use client";

import {
  AnimatePresence,
  motion,
  useAnimationControls,
  useReducedMotionConfig,
} from "motion/react";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import type { PetStateInput } from "@/components/avatar/use-pet-state";
import {
  useMoodTransition,
  useScreenMood,
} from "@/components/design/screen-mood";
import { useSound } from "@/components/design/use-sound";
import { HomePet } from "@/components/home/home-pet";
import { MOOD_RULES } from "@/lib/design/moods";
import { cn } from "@/lib/utils";

// Every third pat the pet jumps for joy instead of a small hop.
const CHEER_EVERY = 3;
// Fredoka 700 sets about 0.54em per letter; the name fills at most 92%
// of the stage, so a long name shrinks instead of running off the paper.
export const NAME_FILL = 170;

/** A heart that rises when the pet is petted: pink with a white rim. */
export function Heart() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden focusable="false" className="w-full">
      <path
        d="M12 21s-7.5-4.6-9.5-9.3C1 8 3.4 4.5 7 4.5c2.1 0 3.6 1.2 5 3 1.4-1.8 2.9-3 5-3 3.6 0 6 3.5 4.5 7.2C19.5 16.4 12 21 12 21Z"
        className="fill-heart stroke-white"
        strokeWidth={2}
      />
    </svg>
  );
}

/**
 * The pet's portrait, the stage of every place: the pet's name set huge
 * in a dark shade of its own coat, and the pet standing in front of it on
 * a soft shadow, ears over the letters. On Today the name is the page's
 * heading; elsewhere it's decoration (the panel holds the heading), and
 * phones draw it smaller so the panel starts higher. `mast` sets other
 * words behind the pet, such as "Galing!" when a recovery ends.
 *
 * Petting is the one interaction. A tap answers at once: hearts rise
 * beside the head and fade, the drawn pet hops (the Rive pet answers the
 * pointer in its own scene), and every third pat it jumps for joy. With
 * reduced motion there's no hop and the hearts only fade. The pet never
 * talks. In an emergency the whole portrait steps aside.
 */
/** The pet's box at each size: overlapping the word, and how wide. */
export const PORTRAIT_BOX = {
  full: "-mt-[27cqw] w-[120cqw] lg:-mt-[min(30cqw,300px)] lg:w-[min(90cqw,900px)]",
  short:
    "-mt-[18cqw] w-[80cqw] lg:-mt-[min(30cqw,300px)] lg:w-[min(90cqw,900px)]",
  medium:
    "-mt-[22cqw] w-[100cqw] lg:-mt-[min(24cqw,240px)] lg:w-[min(75cqw,750px)]",
} as const;

export function PetPortrait({
  nameInk,
  heading = true,
  size = "full",
  mast,
  ring = false,
  celebrate = false,
  ...input
}: PetStateInput & {
  /** The name's colour, from `coatInk`. */
  nameInk: string;
  /** Whether the name is the page's `<h1>` (Today) or decoration. */
  heading?: boolean;
  /**
   * "short" draws a smaller pet on phones, for places other than Today;
   * "medium" stands the pet a little back on both, so the word behind it
   * still reads (Galing!).
   */
  size?: "full" | "short" | "medium";
  /** Words behind the pet in place of its name. */
  mast?: string;
  /** Stand the pet in the exam ring, while a check runs. */
  ring?: boolean;
  /** Cheer once, a beat after the pet appears (a finished recovery). */
  celebrate?: boolean;
}) {
  const rules = MOOD_RULES[useScreenMood()];
  const reduce = useReducedMotionConfig() ?? false;
  const body = useAnimationControls();
  const settle = useMoodTransition("snappy");
  const play = useSound();
  const taps = useRef(0);
  const petButton = useRef<HTMLButtonElement>(null);
  const [cheer, setCheer] = useState(0);
  const [hearts, setHearts] = useState<{ key: number; side: number }[]>([]);
  // Plays once; a later change of the sound setting doesn't replay it.
  const cheerOnce = useEffectEvent(() => {
    play("cheer");
    setCheer((count) => count + 1);
  });
  useEffect(() => {
    if (!celebrate || !rules.avatar) return;
    const timer = window.setTimeout(cheerOnce, 400);
    return () => window.clearTimeout(timer);
  }, [celebrate, rules.avatar]);

  if (!rules.avatar) return null;
  const name = input.pet.name;
  const words = mast ?? name;
  const letters = Math.max(words.length, 1);
  const Name = heading ? "h1" : "p";
  const short = size === "short";

  // The Rive pet answers taps inside its own scene, so the drawn pet's hop
  // would only fight it.
  const riveDraws = () =>
    petButton.current?.querySelector('[data-renderer="rive"]') != null;

  async function pat(byPointer: boolean) {
    taps.current += 1;
    const tap = taps.current;
    setHearts((current) => [
      ...current.slice(-3),
      { key: Date.now(), side: tap % 2 },
    ]);
    const cheers = tap % CHEER_EVERY === 0;
    play(cheers ? "cheer" : "tap");
    if (cheers) {
      setCheer((count) => count + 1);
      return;
    }
    // A tap already reached the Rive scene; a key press didn't.
    if (reduce || (riveDraws() && byPointer)) return;
    // A hop with gravity, under half a second. A newer tap takes over.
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
      aria-labelledby={heading ? "portrait-name" : undefined}
      aria-label={heading ? undefined : name}
      className="@container relative isolate flex flex-col items-center overflow-x-clip"
    >
      <Name
        id={heading ? "portrait-name" : undefined}
        aria-hidden={heading ? undefined : true}
        className={cn(
          "relative z-0 w-full text-center font-heading leading-[0.8] font-bold tracking-[-0.025em] whitespace-nowrap select-none lg:[--name-max:min(24cqw,260px)]",
          short ? "[--name-max:19cqw]" : "[--name-max:28cqw]",
        )}
        style={{
          color: nameInk,
          fontSize: `min(var(--name-max), ${NAME_FILL / letters}cqw)`,
        }}
      >
        {words}
      </Name>

      <div
        className={cn("relative z-10 max-w-none shrink-0", PORTRAIT_BOX[size])}
      >
        {/* The floor shadow, warm like the paper it falls on. */}
        <span
          aria-hidden
          className="absolute inset-x-[12%] bottom-[2%] h-[8%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(74_48_24/0.24),transparent)]"
        />
        {ring && (
          // Still, like the rest of a running check: no pulse.
          <span
            aria-hidden
            className="absolute inset-x-[14%] bottom-[-2%] h-[13%] rounded-[50%] shadow-[0_0_0_3px_var(--color-ube),0_0_0_14px_color-mix(in_oklab,var(--color-ube)_12%,transparent),0_0_0_28px_color-mix(in_oklab,var(--color-ube)_6%,transparent)]"
          />
        )}
        <motion.button
          ref={petButton}
          type="button"
          // detail is 0 when a key pressed the button.
          onClick={(event) => void pat(event.detail > 0)}
          animate={body}
          aria-label={`Pet ${name}`}
          className="relative block w-full origin-bottom cursor-pointer rounded-[40%] outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid"
        >
          <HomePet {...input} cheer={cheer} className="w-full" />
        </motion.button>

        {/* Hearts rise beside the head and fade: a reaction, never words. */}
        <div
          aria-hidden
          className="pointer-events-none absolute top-[22%] right-[2%] h-[30%] w-[22%]"
        >
          <AnimatePresence>
            {hearts.map(({ key, side }) => (
              <motion.span
                key={key}
                initial={{ opacity: 0, y: 0, scale: 0.7 }}
                animate={{ opacity: [0, 1, 0], y: reduce ? 0 : -48, scale: 1 }}
                transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
                onAnimationComplete={() =>
                  setHearts((current) =>
                    current.filter((item) => item.key !== key),
                  )
                }
                className="absolute bottom-0 w-[48%]"
                style={{ left: side === 0 ? "0%" : "46%" }}
              >
                <Heart />
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

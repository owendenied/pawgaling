"use client";

import {
  AnimatePresence,
  motion,
  useAnimationControls,
  useReducedMotionConfig,
} from "motion/react";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { PetStateInput } from "@/components/avatar/use-pet-state";
import { useMoodTransition } from "@/components/design/screen-mood";
import { enter } from "@/lib/design/motion";
import type { Sky } from "@/lib/format/time-of-day";
import { cn } from "@/lib/utils";

import { HomePet } from "./home-pet";

// How long a speech bubble stays up.
const BUBBLE_MS = 2600;
// The greeting waits for the pet's wave (HomePet waves at 600ms).
const GREETING_DELAY_MS = 900;

/*
 * What the pet says when tapped. Only hellos and thanks: the pet never
 * says anything about its health (results are written in the app's own
 * neutral voice, on the screens that carry the disclaimer).
 */
const LINES = {
  dog: ["Arf! Hi!", "Laro tayo?", "Salamat sa alaga!"],
  cat: ["Meow!", "Prrr…", "Salamat sa alaga!"],
} as const;

/*
 * The stage's sky follows Manila time, in flat bands of colour, never a
 * gradient. Night gets a few stars; day gets the sun.
 */
const SKIES: Record<Sky, { sky: string; floor: string; orb: string }> = {
  morning: { sky: "bg-sky-tint", floor: "bg-snow", orb: "bg-mango" },
  golden: { sky: "bg-mango-tint", floor: "bg-snow", orb: "bg-papaya" },
  night: { sky: "bg-ube-tint", floor: "bg-snow", orb: "bg-snow" },
};

const STARS = [
  { left: "14%", top: "18%", size: "size-1.5" },
  { left: "30%", top: "9%", size: "size-1" },
  { left: "62%", top: "14%", size: "size-1.5" },
  { left: "86%", top: "30%", size: "size-1" },
];

/**
 * Home's stage: the pet, big, in a flat scene whose sky follows the time
 * of day. The pet answers a tap at once: it squishes on press, hops on a
 * spring when released, and says a short hello in a real-text speech
 * bubble (announced politely). It greets the owner once when Home opens.
 * With reduced motion it doesn't hop; the bubble only fades.
 *
 * `topLeft` and `topRight` sit over the sky: the pet chip and the care
 * streak.
 */
export function PetStage({
  sky,
  greetingLine,
  topLeft,
  topRight,
  className,
  ...input
}: PetStateInput & {
  sky: Sky;
  /** Said once when the stage opens, e.g. "Magandang gabi!". */
  greetingLine: string;
  topLeft?: ReactNode;
  topRight?: ReactNode;
  className?: string;
}) {
  const scene = SKIES[sky];
  const name = input.pet.name;
  const lines = LINES[input.pet.species === "cat" ? "cat" : "dog"];
  const reduce = useReducedMotionConfig() ?? false;
  const body = useAnimationControls();
  const lift = useMoodTransition("snappy");
  const settle = useMoodTransition("bouncy");
  const [bubble, setBubble] = useState<{ key: number; text: string } | null>(
    null,
  );
  const said = useRef(0);
  const hide = useRef<ReturnType<typeof setTimeout>>(undefined);

  function say(text: string) {
    clearTimeout(hide.current);
    setBubble({ key: Date.now(), text });
    hide.current = setTimeout(() => setBubble(null), BUBBLE_MS);
  }

  const greet = useEffectEvent(() => say(greetingLine));

  useEffect(() => {
    const timer = setTimeout(greet, GREETING_DELAY_MS);
    return () => {
      clearTimeout(timer);
      clearTimeout(hide.current);
    };
  }, []);

  async function hop() {
    say(lines[said.current % lines.length]);
    said.current += 1;
    if (reduce) return;
    // Up with a slight stretch, down with a squash, then a springy settle:
    // springs keep their speed if the owner taps again mid-hop.
    await body.start({ y: -26, scaleX: 0.96, scaleY: 1.05, transition: lift });
    await body.start({ y: 0, scaleX: 1.06, scaleY: 0.93, transition: lift });
    await body.start({ scaleX: 1, scaleY: 1, transition: settle });
  }

  return (
    <section
      aria-label={`${name}'s corner`}
      className={cn(
        "relative isolate overflow-hidden rounded-stage border-2 border-line",
        scene.sky,
        className,
      )}
    >
      {/* The scene: sun or moon, a few stars at night, the floor. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <span
          className={cn(
            "absolute top-[16%] right-[14%] size-14 rounded-full lg:size-20",
            scene.orb,
            sky === "night" &&
              "shadow-[inset_-10px_-4px_0_var(--color-ube-tint)]",
          )}
        />
        {sky === "night" &&
          STARS.map((star) => (
            <span
              key={`${star.left}-${star.top}`}
              className={cn("absolute rounded-full bg-snow", star.size)}
              style={{ left: star.left, top: star.top }}
            />
          ))}
        <span
          className={cn(
            "absolute inset-x-0 bottom-0 h-[30%] rounded-t-[50%_24px]",
            scene.floor,
          )}
        />
      </div>

      {(topLeft || topRight) && (
        <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-3 md:p-4">
          <div className="min-w-0">{topLeft}</div>
          <div className="shrink-0">{topRight}</div>
        </div>
      )}

      <div className="absolute inset-x-0 bottom-[12%] flex flex-col items-center">
        {/* The bubble: real text, read out politely. */}
        <div aria-live="polite" className="h-14 lg:h-16">
          <AnimatePresence>
            {bubble && (
              <motion.p
                key={bubble.key}
                variants={enter.drop}
                initial="hidden"
                animate="shown"
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                transition={lift}
                className="relative rounded-2xl border-2 border-line bg-snow px-4 py-2 font-heading text-[17px] font-semibold text-ink after:absolute after:-bottom-[7px] after:left-1/2 after:size-3 after:-translate-x-1/2 after:rotate-45 after:border-r-2 after:border-b-2 after:border-line after:bg-snow lg:text-[19px]"
              >
                {bubble.text}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <motion.button
          type="button"
          onClick={hop}
          whileTap={reduce ? undefined : { scale: 0.97 }}
          animate={body}
          aria-label={`Say hi to ${name}`}
          className="relative w-[64%] max-w-[460px] origin-bottom cursor-pointer rounded-[40%] outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid md:w-[52%] lg:w-[60%]"
        >
          <HomePet {...input} className="w-full" />
        </motion.button>
        {/* The pet's shadow stays on the floor while it hops. */}
        <span
          aria-hidden
          className="-mt-[4%] h-3 w-[40%] max-w-[280px] rounded-full bg-ink/8 md:w-[32%] lg:h-4 lg:w-[36%]"
        />
      </div>
    </section>
  );
}

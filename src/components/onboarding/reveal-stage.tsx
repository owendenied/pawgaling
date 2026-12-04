"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import type { Ref } from "react";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import type { PetAvatarHandle } from "@/components/avatar/types";
import { useMoodTransition } from "@/components/design/screen-mood";
import { FlowStage } from "@/components/lambing/flow-stage";
import { Heart } from "@/components/lambing/pet-portrait";
import { useWide } from "@/components/lambing/use-wide";
import { coatInk } from "@/lib/design/coat-ink";
import { enter } from "@/lib/design/motion";
import type { Species } from "@/lib/types/common";
import type { AvatarTraits } from "@/lib/types/pet";
import { cn } from "@/lib/utils";

// Fredoka 700 sets about 0.54em per letter, as on the pet's portrait.
const NAME_FILL = 170;

/**
 * The new look's reveal: the new pet standing in front of its name, set
 * in a dark shade of the coat it was just given, as every pet stands on
 * its portrait. On desktop it fills the stage; on phones it heads the
 * step, and stays pinned, smaller, while the look is adjusted. The pet is
 * drawn once (one live canvas), wherever the screen puts it.
 *
 * When the twin finishes building, two hearts rise beside its head: a
 * reaction, never words. "Compare with photo" lays the owner's photo
 * beside it.
 */
export function RevealStage({
  name,
  species,
  traits,
  mood,
  celebrate,
  photoUrl,
  compact,
  avatarRef,
  pinnedRef,
}: {
  name: string;
  species: Species;
  /** The traits shown now (the twin builds them up part by part). */
  traits: AvatarTraits;
  mood: number;
  /** The twin is whole: the hearts rise and the pet celebrates. */
  celebrate: boolean;
  /** The owner's photo, laid beside the pet to compare; null hides it. */
  photoUrl: string | null;
  /** Phones: smaller and pinned, while the editor is open. */
  compact: boolean;
  avatarRef: Ref<PetAvatarHandle>;
  /** The phone's pinned block, so scrolling stops below it. */
  pinnedRef: Ref<HTMLDivElement>;
}) {
  const wide = useWide();
  const portrait = (
    <Portrait
      name={name}
      species={species}
      traits={traits}
      mood={mood}
      celebrate={celebrate}
      photoUrl={photoUrl}
      small={!wide && compact}
      avatarRef={avatarRef}
    />
  );

  if (wide) {
    return (
      <FlowStage inline={false}>
        <div className="flex h-full flex-col justify-center pt-[84px] pb-28">
          {portrait}
        </div>
      </FlowStage>
    );
  }
  return (
    <div
      ref={pinnedRef}
      className={cn(
        "-mx-5 -mt-1 mb-4",
        compact && "sticky top-16 z-20 bg-paper pb-2",
      )}
    >
      {portrait}
    </div>
  );
}

function Portrait({
  name,
  species,
  traits,
  mood,
  celebrate,
  photoUrl,
  small,
  avatarRef,
}: {
  name: string;
  species: Species;
  traits: AvatarTraits;
  mood: number;
  celebrate: boolean;
  photoUrl: string | null;
  small: boolean;
  avatarRef: Ref<PetAvatarHandle>;
}) {
  const reduce = useReducedMotionConfig() ?? false;
  const pop = useMoodTransition("celebrate");
  const letters = Math.max(name.length, 1);

  return (
    <section
      aria-label={name}
      className="@container relative isolate flex flex-col items-center overflow-x-clip"
    >
      <p
        aria-hidden
        className={cn(
          "relative z-0 w-full text-center font-heading leading-[0.8] font-bold tracking-[-0.025em] whitespace-nowrap transition-colors duration-200 select-none lg:[--name-max:min(24cqw,260px)]",
          small ? "[--name-max:14cqw]" : "[--name-max:24cqw]",
        )}
        style={{
          color: coatInk(traits.coatPrimary),
          fontSize: `min(var(--name-max), ${NAME_FILL / letters}cqw)`,
        }}
      >
        {name}
      </p>

      <div
        className={cn(
          // A little smaller than on Today: the panel beside it is busier.
          "relative z-10 max-w-none shrink-0 lg:-mt-[min(21cqw,210px)] lg:w-[min(72cqw,720px)]",
          small ? "-mt-[9cqw] w-[48cqw]" : "-mt-[20cqw] w-[100cqw]",
        )}
      >
        {/* The floor shadow, warm like the paper it falls on. */}
        <span
          aria-hidden
          className="absolute inset-x-[12%] bottom-[2%] h-[8%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(74_48_24/0.24),transparent)]"
        />
        <motion.div
          variants={enter.pop}
          initial={reduce ? false : "hidden"}
          animate="shown"
          transition={pop}
          className="relative"
        >
          <PetAvatar
            stage
            ref={avatarRef}
            species={species}
            {...traits}
            health={100}
            energy={90}
            mood={mood}
            bandage={0}
            examined={false}
            aria-label={`${name}'s avatar`}
          />
        </motion.div>
        {celebrate && <RisingHearts />}
      </div>

      {photoUrl && (
        <motion.div
          variants={{
            hidden: { ...enter.pop.hidden, rotate: -6 },
            shown: { ...enter.pop.shown, rotate: -6 },
          }}
          initial={reduce ? false : "hidden"}
          animate="shown"
          transition={pop}
          className={cn(
            "absolute z-20 rounded-2xl bg-snow p-2 pb-6 shadow-[0_30px_60px_-30px_rgb(43_40_64/0.45)]",
            small
              ? "top-1 left-4 w-20 p-1 pb-3"
              : "top-[14%] left-[6%] w-[30cqw] max-w-64",
          )}
        >
          {/* The owner's own photo, as a local preview. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoUrl}
            alt={`Photo of ${name}`}
            className="aspect-square w-full rounded-xl object-cover"
          />
        </motion.div>
      )}
    </section>
  );
}

/** Two hearts rise beside the head once, and stay a moment. */
function RisingHearts() {
  const reduce = useReducedMotionConfig() ?? false;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute top-[10%] right-[12%] h-[30%] w-[22%]"
    >
      {[
        { left: "0%", top: "40%", size: "w-[44%]", delay: 0 },
        { left: "52%", top: "8%", size: "w-[30%]", delay: 0.18 },
      ].map((heart) => (
        <motion.span
          key={heart.left}
          initial={{ opacity: 0, y: reduce ? 0 : 24, scale: 0.7 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            duration: 0.5,
            delay: heart.delay,
            ease: [0.23, 1, 0.32, 1],
          }}
          className={cn("absolute", heart.size)}
          style={{ left: heart.left, top: heart.top }}
        >
          <Heart />
        </motion.span>
      ))}
    </div>
  );
}

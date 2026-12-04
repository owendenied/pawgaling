"use client";

import { animate, useInView, useReducedMotionConfig } from "motion/react";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { useScreenMood } from "@/components/design/screen-mood";
import { useLambing } from "@/components/lambing/look-context";
import { cn } from "@/lib/utils";

const noop = () => () => {};

const TONES = {
  mango: {
    frame: "border-mango bg-mango text-ink",
    icon: "text-mango-ink",
    tint: "bg-mango-tint text-mango-ink",
  },
  calamansi: {
    frame: "border-calamansi bg-calamansi text-ink",
    icon: "text-calamansi-ink",
    tint: "bg-calamansi-tint text-calamansi-ink",
  },
  sky: {
    frame: "border-sky bg-sky text-ink",
    icon: "text-sky-ink",
    tint: "bg-sky-tint text-sky-ink",
  },
  ube: {
    frame: "border-ube bg-ube text-white",
    icon: "text-ube",
    tint: "bg-ube-tint text-ube-ink",
  },
} as const;

interface StatTileProps {
  /** The eyebrow on the coloured band: "Days", "Check-ins". */
  label: string;
  value: number;
  tone: keyof typeof TONES;
  icon?: ReactNode;
  /** Seconds to wait before counting, so tiles count one after another. */
  delay?: number;
}

/**
 * A celebration stat: a coloured 2px frame with a band on top carrying an
 * eyebrow, and a white body with an icon and a number that counts up once
 * it's on screen. With reduced motion, or outside the pet's world, the
 * final number shows straight away. Screen readers only hear the final
 * number.
 */
export function StatTile({
  label,
  value,
  tone,
  icon,
  delay = 0,
}: StatTileProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  // Follows both the device and the in-app setting (<MotionPreferences>).
  const reduce = useReducedMotionConfig() ?? false;
  const mood = useScreenMood();
  // The server can't know the motion setting, so the first render (on
  // both sides) shows the final number; counting starts once mounted.
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const counts = mounted && !reduce && mood === "petWorld";
  // Holds the final number until the count-up actually starts (after its
  // stagger delay), so a tile never sits at 0 waiting its turn.
  const [count, setCount] = useState(value);
  const style = TONES[tone];
  const lambing = useLambing() !== null;

  useEffect(() => {
    if (!counts || !inView) return;
    const controls = animate(0, value, {
      duration: Math.min(0.4 + value * 0.05, 1.1),
      delay,
      ease: [0.23, 1, 0.32, 1],
      onUpdate: (latest) => setCount(Math.round(latest)),
    });
    return () => controls.stop();
  }, [counts, inView, value, delay]);

  // The new look: a tinted tile, the number first and the label under
  // it in the tone's ink (4.9:1 or more on its tint).
  if (lambing)
    return (
      <div
        ref={ref}
        className={cn("rounded-[22px] px-3 py-3 lg:px-3.5", style.tint)}
      >
        <span
          aria-hidden
          className="block font-heading text-[34px] leading-none font-bold text-ink tabular-nums"
        >
          {counts ? count : value}
        </span>
        <span className="sr-only">{value}</span>
        <p className="mt-2 flex items-center gap-1 text-[14px] font-extrabold whitespace-nowrap lg:gap-1.5 [&_svg]:size-4 [&_svg]:shrink-0">
          {icon && <span aria-hidden>{icon}</span>}
          {label}
        </p>
      </div>
    );

  return (
    <div
      ref={ref}
      className={cn("overflow-hidden rounded-2xl border-2", style.frame)}
    >
      <p className="px-2 py-1.5 text-center type-eyebrow">{label}</p>
      <div className="flex items-center justify-center gap-2 rounded-t-[13px] bg-snow px-3 py-3.5 text-ink">
        {icon && (
          <span aria-hidden className={cn("[&_svg]:size-7", style.icon)}>
            {icon}
          </span>
        )}
        <span className="type-stat" aria-hidden>
          {counts ? count : value}
        </span>
        <span className="sr-only">{value}</span>
      </div>
    </div>
  );
}

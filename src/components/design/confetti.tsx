"use client";

import { useReducedMotionConfig } from "motion/react";
import { useEffect, useMemo, useState } from "react";

import { useScreenMood } from "./screen-mood";

const COLORS = [
  "var(--color-ube)",
  "var(--color-mango)",
  "var(--color-papaya)",
  "var(--color-calamansi)",
  "var(--color-sky)",
];
const PIECES = 40;
const LIFETIME_MS = 1600;

/**
 * A small seeded random (mulberry32), so the server and the browser draw
 * the same burst. Whole-number maths only: Math.sin gives slightly
 * different results in Node and in a browser, which made the two bursts
 * differ and React report a mismatch.
 *
 * @param seed - A whole number.
 * @returns A number from 0 up to, but not including, 1.
 */
function random(seed: number) {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/**
 * Forty flat pieces in the five job colours, falling from the top of the
 * screen for about 1.2s. Only transform and opacity move (the Web
 * Animations API, so it stays smooth while the page is busy). Drawn once,
 * then removed. Hidden from screen readers. It never plays with reduced
 * motion or outside the pet's world; the screen's own headline carries
 * the moment instead.
 *
 * @param fire - Bump this number to play the burst again.
 */
export function Confetti({ fire = 1 }: { fire?: number }) {
  // Gate on client mount so reduced-motion preference never mismatches SSR.
  const [mounted, setMounted] = useState(false);
  // Follows both the device and the in-app setting (<MotionPreferences>).
  const reduce = useReducedMotionConfig() ?? false;
  const mood = useScreenMood();
  // The burst that has finished and been removed.
  const [doneFor, setDoneFor] = useState<number | null>(null);
  const plays = mounted && !reduce && mood === "petWorld" && fire > 0;

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMounted(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const pieces = useMemo(
    () =>
      Array.from({ length: PIECES }, (_, index) => {
        const r = (offset: number) => random(index * 7 + offset + fire * 101);
        return {
          left: r(1) * 100,
          size: 8 + r(2) * 8,
          round: r(3) > 0.6,
          color: COLORS[index % COLORS.length],
          drift: (r(4) - 0.5) * 160,
          fall: 70 + r(5) * 40,
          spin: (r(6) - 0.5) * 900,
          delay: r(7) * 220,
          duration: 1000 + r(8) * 500,
        };
      }),
    [fire],
  );

  useEffect(() => {
    if (!plays) return;
    const timer = window.setTimeout(() => setDoneFor(fire), LIFETIME_MS + 400);
    return () => window.clearTimeout(timer);
  }, [plays, fire]);

  if (!plays || doneFor === fire) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {pieces.map((piece, index) => (
        <span
          key={`${fire}-${index}`}
          ref={(node) => {
            if (!node || node.dataset.played) return;
            node.dataset.played = "true";
            node.animate(
              [
                { transform: "translate(0, -20px) rotate(0deg)", opacity: 1 },
                { opacity: 1, offset: 0.75 },
                {
                  transform: `translate(${piece.drift}px, ${piece.fall}vh) rotate(${piece.spin}deg)`,
                  opacity: 0,
                },
              ],
              {
                duration: piece.duration,
                delay: piece.delay,
                easing: "cubic-bezier(0.2, 0.6, 0.35, 1)",
                fill: "both",
              },
            );
          }}
          className="absolute top-0 block"
          style={{
            left: `${piece.left}%`,
            width: piece.size,
            height: piece.round ? piece.size : piece.size * 0.55,
            borderRadius: piece.round ? "9999px" : "2px",
            backgroundColor: piece.color,
          }}
        />
      ))}
    </div>
  );
}

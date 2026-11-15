"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

import { useLanguage } from "@/lib/copy/language-provider";
import { touches, type Language } from "@/lib/copy/touches";
import { cn } from "@/lib/utils";

/*
 * Product tips shown while something loads. They're about using the app,
 * never about care: health information stays on the result screens, in
 * the app's neutral voice.
 */
export const productTips = (language: Language): readonly string[] => [
  "You can describe what's wrong in English, Filipino or Taglish.",
  "A short, steady clip from the side shows a limp best.",
  "Your vet summary collects every check, record and dose in one page.",
  "Reminders arrive by email, so they work on any phone.",
  "Tap where it hurts on your pet, or pick the place from the list.",
  touches.streakTip(language),
];

const TIP_MS = 4000;

/**
 * One tip at a time, cross-fading to the next every four seconds. With
 * reduced motion they swap without fading.
 */
export function LoadingTips({
  tips: custom,
  className,
}: {
  /** Tips for one task, in place of the product tips. */
  tips?: readonly string[];
  className?: string;
}) {
  const language = useLanguage();
  const tips = custom ?? productTips(language);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % tips.length),
      TIP_MS,
    );
    return () => window.clearInterval(timer);
  }, [tips.length]);

  return (
    <div
      className={cn(
        "relative min-h-[88px] w-full max-w-md rounded-card border-2 border-line bg-snow px-5 py-4",
        className,
      )}
    >
      <p className="type-eyebrow text-sky-ink">Tip</p>
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={index}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="mt-1 text-base font-bold text-ink"
        >
          {tips[index]}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

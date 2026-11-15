"use client";

import { AnimatePresence, motion } from "motion/react";

import { useMoodTransition } from "@/components/design/screen-mood";
import { enter } from "@/lib/design/motion";

import { Tick } from "./option-card";

/**
 * The footer confirmation: a calamansi-tint band that rises from the
 * bottom with a tick and two words ("Saved!", "Given!"). It never judges;
 * it only says something went through. Announced politely. With reduced
 * motion Motion turns the rise into a fade.
 */
export function ConfirmBanner({
  message,
  detail,
}: {
  /** Two words, or null when there's nothing to confirm. */
  message: string | null;
  detail?: string;
}) {
  const transition = useMoodTransition("snappy");
  return (
    <div role="status" aria-live="polite">
      <AnimatePresence>
        {message && (
          <motion.div
            key={message}
            variants={enter.banner}
            initial="hidden"
            animate="shown"
            exit="gone"
            transition={transition}
            className="fixed inset-x-0 bottom-0 z-50 border-t-2 border-calamansi bg-calamansi-tint px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] print:hidden"
          >
            <div className="mx-auto flex max-w-2xl items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-snow text-calamansi-ink">
                <Tick className="size-6" />
              </span>
              <span>
                <span className="block font-heading text-[22px] font-bold text-calamansi-ink">
                  {message}
                </span>
                {detail && (
                  <span className="block text-[15px] font-semibold text-calamansi-ink">
                    {detail}
                  </span>
                )}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

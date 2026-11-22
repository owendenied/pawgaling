"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { SeamlessLoopVideo } from "@/components/design/seamless-loop-video";
import { buttonVariants } from "@/components/ui/button";
import { startDemo } from "@/lib/auth/actions";

import { AndroidNote } from "./android-note";
import { DemoButton } from "./demo-button";

const SPRING = {
  type: "spring" as const,
  stiffness: 240,
  damping: 22,
};

/**
 * Duolingo's signature closing finale:
 * Big centered `ube` headline + chunky 3D CTA above a deep U-shaped `ube`
 * valley wave. Scrolling into view pops the transparent-alpha Wave Finale
 * animation (Bantay inside the purple phone surrounded by floating medal,
 * heart, trophy, checkmark, coins, and stethoscope) cleanly into the valley.
 */
export function WaveFinale() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const reduceMotion = useReducedMotionConfig() ?? false;
  const shown = reduceMotion || inView;

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      aria-labelledby="closing-title"
      className="relative overflow-hidden bg-snow pt-16 lg:pt-24"
    >
      <div className="relative z-20 mx-auto flex max-w-[960px] flex-col items-center px-4 text-center md:px-8">
        <h2
          id="closing-title"
          className="font-heading text-[38px] leading-[1.06] font-bold text-ube sm:text-[48px] lg:text-[56px]"
        >
          Say hello to Bantay
        </h2>
        <p className="mt-3 max-w-[30em] type-body">
          Try everything with a sample pet. Nothing is saved, and you can make
          an account later.
        </p>

        <form action={startDemo} className="mt-7 w-full max-w-[330px]">
          <DemoButton
            className={buttonVariants({
              size: "lg",
              className:
                "w-full text-[15px] tracking-[0.06em] uppercase [--depth:5px]",
            })}
          >
            Try it with a sample pet
          </DemoButton>
        </form>

        <div className="mt-5 flex flex-col items-center gap-2">
          <AndroidNote />
          <p className="type-caption text-muted">
            On an iPhone? Open Pawgaling in Safari and add it to your Home
            Screen.
          </p>
        </div>
      </div>

      {/* Stage cradled inside Duolingo's deep U-valley wave */}
      <div
        ref={stageRef}
        className="relative mt-6 flex w-full items-end justify-center pt-2 sm:mt-4 sm:pt-4"
      >
        {/*
         * Deep U-valley ube wave using xMidYMax slice so the bowl keeps its
         * smooth wide curve on phones (320-430px) and extends flat purple
         * shoulders cleanly to ultrawide edges without squashing into a V.
         * Extends 4px below the section edge to prevent any subpixel hairline
         * against the ube footer.
         */}
        <svg
          aria-hidden
          viewBox="0 0 4000 324"
          preserveAspectRatio="xMidYMax slice"
          className="pointer-events-none absolute inset-x-0 -bottom-1 z-10 block h-[58%] w-full sm:h-[64%] lg:h-[66%]"
        >
          <path
            d="M0,96 L1520,96 C1680,96 1730,224 1820,262 C1895,292 1950,300 2000,300 C2050,300 2105,292 2180,262 C2270,224 2320,96 2480,96 L4000,96 L4000,324 L0,324 Z"
            fill="#7A4FF0"
          />
        </svg>

        {/* Scroll-triggered transparent-alpha Wave Finale animation */}
        <motion.div
          data-asset-slot="landing-wave-finale"
          initial={reduceMotion ? false : { opacity: 0, y: 44, scale: 0.92 }}
          animate={
            shown
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 0, y: 44, scale: 0.92 }
          }
          transition={SPRING}
          className="relative z-20 mx-auto mb-6 w-full max-w-[440px] px-4 sm:mb-10 sm:max-w-[580px] lg:mb-12 lg:max-w-[700px]"
        >
          <SeamlessLoopVideo
            webmSrc="/landing/wave-finale.webm"
            mp4Src="/landing/wave-finale.mp4"
            ariaLabel="Bantay smiling and bobbing inside a purple phone surrounded by floating paw medal, heart, trophy, checkmark, gold paw coins, and stethoscope"
          />
        </motion.div>
      </div>
    </section>
  );
}

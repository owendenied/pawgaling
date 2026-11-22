"use client";

import { SeamlessLoopVideo } from "@/components/design/seamless-loop-video";
import { cn } from "@/lib/utils";

/**
 * Duolingo-style Hero Swarm stage (Landing Asset #1):
 * Transparent-alpha VP9 WebM (with pure-#FFFFFF H.264 fallback) encoded as a
 * true forward+reverse ping-pong loop — zero background seam, zero loop cut.
 */
export function DuoHeroStage({ className }: { className?: string }) {
  return (
    <div
      data-asset-slot="landing-hero"
      className={cn(
        "relative mx-auto flex w-full max-w-[540px] items-center justify-center",
        className,
      )}
    >
      <SeamlessLoopVideo
        webmSrc="/landing/hero-swarm.webm"
        mp4Src="/landing/hero-swarm.mp4"
        ariaLabel="Floating flat-vector dogs and cats — Siamese, Shih Tzu, Corgi, Persian, Mingming and a Dachshund on a purple phone, and Bantay leaping happily"
      />
    </div>
  );
}

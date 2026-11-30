"use client";

import { useReducedMotionConfig } from "motion/react";
import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

/**
 * Plays a pre-processed, mathematically seamless ping-pong animation with a
 * true transparent alpha channel (`WebM VP9 yuva420p`) and a pure `#FFFFFF`
 * H.264 MP4 fallback for Safari. Zero JS crossfade, zero ghosting, zero seam.
 */
export function SeamlessLoopVideo({
  webmSrc,
  mp4Src,
  ariaLabel,
  className,
}: {
  webmSrc: string;
  mp4Src: string;
  ariaLabel: string;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const wasPausedForMotion = useRef(false);
  const reduceMotion = useReducedMotionConfig() ?? false;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (reduceMotion) {
      wasPausedForMotion.current = true;
      video.pause?.();
      video.currentTime = 0;
    } else if (wasPausedForMotion.current) {
      wasPausedForMotion.current = false;
      const result = video.play?.() as Promise<void> | undefined;
      if (result && typeof result.catch === "function") {
        void result.catch(() => {});
      }
    }
  }, [reduceMotion]);

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className={cn("relative w-full select-none", className)}
    >
      <video
        ref={videoRef}
        autoPlay={!reduceMotion}
        loop
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        className="block h-auto w-full object-contain"
      >
        <source src={webmSrc} type="video/webm" />
        <source src={mp4Src} type="video/mp4" />
      </video>
    </div>
  );
}

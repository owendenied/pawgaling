"use client";

import { useEffect, useState, type RefObject } from "react";

import { modelLook } from "./model-look";
import { portraitSize } from "./portrait-key";
import type { PetAvatarState, PetAvatarTraits } from "./types";
import { SLOW_MS } from "./use-three-status";
import { visibleTimeout } from "./visible-timeout";

/**
 * The 3D pet as a still picture, for a small avatar. Measures the box,
 * asks the portrait renderer (loaded on first use) for a picture at that
 * size, and keeps the last picture on screen while a new one is drawn.
 *
 * @param avatar - The avatar's traits and state; null when this avatar
 *   shouldn't be a portrait.
 * @param box - The avatar's box, measured for the picture's size.
 * @returns `src`, an image URL or null while there's none; `waiting`,
 *   true until the first picture arrives (show nothing rather than the
 *   SVG pet, which the picture would replace), false once it fails or
 *   takes longer than `SLOW_MS` of visible time (show the SVG pet).
 */
export function usePortrait(
  avatar: (PetAvatarTraits & PetAvatarState) | null,
  box: RefObject<HTMLElement | null>,
): { src: string | null; waiting: boolean } {
  const [src, setSrc] = useState<string | null>(null);
  const [width, setWidth] = useState(0);
  const [givenUp, setGivenUp] = useState(false);

  // Only the first picture is waited for; later ones replace it in place.
  const wanted = avatar !== null && !givenUp;
  useEffect(() => {
    if (!wanted || src) return;
    return visibleTimeout(() => setGivenUp(true), SLOW_MS);
  }, [wanted, src]);

  useEffect(() => {
    const element = box.current;
    if (!avatar || !element) return;
    const measure = () => setWidth(element.getBoundingClientRect().width);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [avatar, box]);

  const size = width > 0 ? portraitSize(width, window.devicePixelRatio) : 0;

  useEffect(() => {
    if (!avatar || size === 0) return;
    let current = true;
    import("./portrait-renderer")
      .then(({ getPortrait }) =>
        getPortrait(modelLook(avatar), avatar.species, size),
      )
      .then((url) => {
        if (current) setSrc(url);
      })
      .catch(() => {
        // The SVG pet shows instead.
        if (current) setGivenUp(true);
      });
    return () => {
      current = false;
    };
  }, [avatar, size]);

  return {
    // A picture that arrives after the SVG pet has shown is dropped, so
    // the pet doesn't change in front of the owner.
    src: wanted ? src : null,
    waiting: wanted && src === null,
  };
}

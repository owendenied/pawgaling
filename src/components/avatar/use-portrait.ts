"use client";

import { useEffect, useState, type RefObject } from "react";

import { modelLook } from "./model-look";
import { portraitSize } from "./portrait-key";
import type { PetAvatarState, PetAvatarTraits } from "./types";

/**
 * The 3D pet as a still picture, for a small avatar. Measures the box,
 * asks the portrait renderer (loaded on first use) for a picture at that
 * size, and keeps the last picture on screen while a new one is drawn.
 *
 * @param avatar - The avatar's traits and state; null when this avatar
 *   shouldn't be a portrait.
 * @param box - The avatar's box, measured for the picture's size.
 * @returns An image URL, or null while there's none (show the SVG pet).
 */
export function usePortrait(
  avatar: (PetAvatarTraits & PetAvatarState) | null,
  box: RefObject<HTMLElement | null>,
): string | null {
  const [src, setSrc] = useState<string | null>(null);
  const [width, setWidth] = useState(0);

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
        // The SVG pet stays.
      });
    return () => {
      current = false;
    };
  }, [avatar, size]);

  return avatar ? src : null;
}

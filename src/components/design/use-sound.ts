"use client";

import { useCallback } from "react";

import { useScreenMood } from "@/components/design/screen-mood";
import { usePreferences } from "@/lib/design/preferences";
import { playSound, soundAllowed, type SoundName } from "@/lib/design/sounds";

/**
 * A function that plays a sound effect when the owner's sound setting is
 * on and the screen's mood allows sound. Results and emergency screens
 * never play one, whatever calls this.
 *
 * @returns `play(name)`.
 */
export function useSound(): (name: SoundName) => void {
  const { soundOn } = usePreferences();
  const mood = useScreenMood();
  return useCallback(
    (name: SoundName) => {
      if (soundAllowed(soundOn, mood)) playSound(name);
    },
    [soundOn, mood],
  );
}

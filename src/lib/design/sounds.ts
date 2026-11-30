import { MOOD_RULES, type ScreenMood } from "@/lib/design/moods";

/*
 * Pawgaling's sound effects, made in the browser with the Web Audio API
 * instead of shipped as audio files: three short, quiet tones weigh
 * nothing to download, need no licence, and can't fail to load. They
 * only play in the pet's world and in flows, never on results or
 * emergencies, and only while the owner's sound setting is on.
 */

/** The app's sound effects. */
export const SOUND_NAMES = ["tap", "cheer", "given"] as const;
export type SoundName = (typeof SOUND_NAMES)[number];

/** One tone in a sound: its pitch, when it starts and how long it rings. */
export interface Tone {
  /** Pitch in hertz. */
  frequency: number;
  /** Start, in seconds after the sound begins. */
  at: number;
  /** How long it rings, in seconds, attack and fade included. */
  duration: number;
}

/*
 * Soft triangle-wave tones in C major, so any two sounds that overlap
 * still agree. Each sound is under half a second.
 */
export const SOUNDS: Record<SoundName, readonly Tone[]> = {
  // Petting the pet: one small, bright pop.
  tap: [{ frequency: 783.99, at: 0, duration: 0.09 }],
  // A jump for joy and Galing!: a rising C–E–G.
  cheer: [
    { frequency: 523.25, at: 0, duration: 0.14 },
    { frequency: 659.25, at: 0.09, duration: 0.14 },
    { frequency: 783.99, at: 0.18, duration: 0.24 },
  ],
  // A dose marked as given: a two-note chime.
  given: [
    { frequency: 880, at: 0, duration: 0.12 },
    { frequency: 1318.51, at: 0.08, duration: 0.2 },
  ],
};

// Loudest point of a tone. Quiet on purpose: phones play these through a
// speaker held close, often in a shared room.
const PEAK_GAIN = 0.08;
// Time to reach the peak; short enough to sound like a tap, long enough
// not to click.
const ATTACK = 0.01;

/**
 * Whether a sound may play: the owner's setting is on and the screen's
 * mood allows sound (results and emergencies never do).
 *
 * @param soundOn - The owner's sound effects setting.
 * @param mood - The mood of the screen asking to play.
 * @returns True when the sound may play.
 */
export function soundAllowed(soundOn: boolean, mood: ScreenMood): boolean {
  return soundOn && MOOD_RULES[mood].sound;
}

let context: AudioContext | null = null;

// One context for the whole app, made on first use: browsers limit how
// many can exist, and only allow sound after the owner has interacted.
function audioContext(): AudioContext | null {
  if (context) return context;
  if (
    typeof window === "undefined" ||
    typeof window.AudioContext !== "function"
  ) {
    return null;
  }
  try {
    context = new AudioContext();
  } catch {
    return null;
  }
  return context;
}

/**
 * Plays a sound effect. Browser only. It doesn't check the owner's
 * setting or the screen's mood: call it through `useSound`, which does.
 * Does nothing where Web Audio is missing, while the page is hidden, or
 * when the browser blocks audio.
 *
 * @param name - Which sound to play.
 */
export function playSound(name: SoundName): void {
  if (typeof document !== "undefined" && document.hidden) return;
  const audio = audioContext();
  if (!audio) return;
  try {
    // A context made before the owner's first tap starts suspended.
    if (audio.state === "suspended") void audio.resume().catch(() => {});
    const start = audio.currentTime;
    for (const tone of SOUNDS[name]) {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = "triangle";
      oscillator.frequency.value = tone.frequency;
      const from = start + tone.at;
      const to = from + tone.duration;
      gain.gain.setValueAtTime(0, from);
      gain.gain.linearRampToValueAtTime(PEAK_GAIN, from + ATTACK);
      // Exponential fades can't reach zero, so it ends just above it.
      gain.gain.exponentialRampToValueAtTime(0.0001, to);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(from);
      oscillator.stop(to);
    }
  } catch {
    // Audio is a nicety: never let it break a tap.
  }
}

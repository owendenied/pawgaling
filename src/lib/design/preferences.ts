import { useSyncExternalStore } from "react";

import {
  DEFAULT_PREFERENCES,
  preferencesSchema,
  type Preferences,
} from "@/lib/types/preferences";

// Kept in this browser for now; it moves to the owner's profile once
// accounts exist.
const STORAGE_KEY = "pawgaling.preferences";

const listeners = new Set<() => void>();
let current: Preferences | null = null;

function read(): Preferences {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    const parsed = preferencesSchema.safeParse(
      stored ? JSON.parse(stored) : {},
    );
    return parsed.success ? parsed.data : DEFAULT_PREFERENCES;
  } catch {
    // Storage blocked (private mode) or bad JSON: use the defaults.
    return DEFAULT_PREFERENCES;
  }
}

function getSnapshot(): Preferences {
  current ??= read();
  return current;
}

// The server can't see this browser's settings, so it renders the defaults
// and the client switches to the stored ones right after hydration.
function getServerSnapshot(): Preferences {
  return DEFAULT_PREFERENCES;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Reads the owner's app settings (sound, reduced motion) and re-renders
 * when they change.
 *
 * @returns The current preferences, or the defaults before hydration.
 */
export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/**
 * Changes some settings, saves them in this browser and updates every
 * component using `usePreferences`.
 *
 * @param changes - The settings to change; others keep their values.
 */
export function updatePreferences(changes: Partial<Preferences>): void {
  current = { ...getSnapshot(), ...changes };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Not saved, but still applied until the page is closed.
  }
  for (const listener of listeners) listener();
}

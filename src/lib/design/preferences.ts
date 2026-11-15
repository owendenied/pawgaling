import { useSyncExternalStore } from "react";

import { LANGUAGE_COOKIE, type Language } from "@/lib/copy/touches";
import {
  DEFAULT_PREFERENCES,
  preferencesSchema,
  type Preferences,
} from "@/lib/types/preferences";

// Kept in this browser for now; it moves to the owner's profile once
// accounts exist.
const STORAGE_KEY = "pawgaling.preferences";

// A year: the language cookie is a setting, not a session.
const LANGUAGE_COOKIE_SECONDS = 60 * 60 * 24 * 365;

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
 * Mirrors the language to a cookie, so pages rendered on the server can
 * follow a setting that lives in this browser. It holds the setting's
 * one word and nothing personal; scripts must be able to write it, so it
 * isn't HttpOnly.
 */
function writeLanguageCookie(language: Language): void {
  try {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${LANGUAGE_COOKIE}=${language}; Path=/; Max-Age=${LANGUAGE_COOKIE_SECONDS}; SameSite=Lax${secure}`;
  } catch {
    // Cookies blocked: server-rendered text keeps the default language.
  }
}

/** Whether this browser still has the language cookie. Browser only. */
export function hasLanguageCookie(): boolean {
  return document.cookie
    .split("; ")
    .some((part) => part.startsWith(`${LANGUAGE_COOKIE}=`));
}

/**
 * The settings saved in this browser, read once. Browser only: on the
 * server, and before hydration, use `usePreferences`.
 */
export function readPreferences(): Preferences {
  return getSnapshot();
}

/**
 * Reads the owner's app settings (sound, reduced motion, language) and
 * re-renders when they change.
 *
 * @returns The current preferences, or the defaults before hydration.
 */
export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/**
 * Changes some settings, saves them in this browser and updates every
 * component using `usePreferences`. A change of language is also
 * written to its cookie; refresh the route afterwards so text rendered
 * on the server follows.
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
  if (changes.language !== undefined) writeLanguageCookie(changes.language);
  for (const listener of listeners) listener();
}

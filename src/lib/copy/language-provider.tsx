"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import {
  hasLanguageCookie,
  readPreferences,
  updatePreferences,
} from "@/lib/design/preferences";

import {
  DEFAULT_LANGUAGE,
  LANGUAGE_COOKIE,
  parseLanguage,
  type Language,
} from "./touches";

const LanguageContext = createContext<Language | null>(null);

/**
 * Gives client components the language the server rendered with, so
 * their first render matches the page and nothing flickers. Mounted once
 * in the signed-in app's layout with `getLanguage()`'s value.
 *
 * The setting is kept in the browser and mirrored to a cookie. If the
 * cookie has gone but the setting says English, this writes it back and
 * refreshes once; if the two disagree, the cookie wins, since it is what
 * the page was rendered from.
 */
export function LanguageProvider({
  language,
  children,
}: {
  language: Language;
  children: ReactNode;
}) {
  const router = useRouter();

  useEffect(() => {
    const stored = readPreferences().language;
    if (stored === language) return;
    if (hasLanguageCookie()) {
      updatePreferences({ language });
    } else {
      // Writes the cookie from the stored setting; the server follows it.
      updatePreferences({ language: stored });
      router.refresh();
    }
  }, [language, router]);

  return <LanguageContext value={language}>{children}</LanguageContext>;
}

function cookieLanguage(): Language {
  const match = document.cookie
    .split("; ")
    .find((part) => part.startsWith(`${LANGUAGE_COOKIE}=`));
  return parseLanguage(match?.slice(LANGUAGE_COOKIE.length + 1));
}

const noSubscription = () => () => {};

/**
 * The language for a client component's text.
 *
 * @returns The server's value inside the signed-in app. Outside it (the
 *   landing page, which stays static), the default at first and then
 *   whatever this browser's cookie says.
 */
export function useLanguage(): Language {
  const provided = useContext(LanguageContext);
  const fromCookie = useSyncExternalStore(
    noSubscription,
    cookieLanguage,
    () => DEFAULT_LANGUAGE,
  );
  return provided ?? fromCookie;
}

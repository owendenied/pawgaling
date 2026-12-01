"use client";

import { createContext, use, useState, type ReactNode } from "react";

import type { DailyCheck } from "@/lib/types/measurements";

interface TodayCheck {
  /** Today's two answers, once both are in. */
  today: DailyCheck | null;
  setToday: (today: DailyCheck) => void;
}

const TodayCheckContext = createContext<TodayCheck>({
  today: null,
  setToday: () => {},
});

/**
 * Shares today's daily check between the card that asks it and the pet in
 * the room, so the pet answers the moment both taps are in, before (or,
 * in the demo, without) a save.
 */
export function TodayCheckProvider({
  initial,
  children,
}: {
  /** The answers already saved today, if any. */
  initial: DailyCheck | null;
  children: ReactNode;
}) {
  const [today, setToday] = useState(initial);
  return (
    <TodayCheckContext value={{ today, setToday }}>
      {children}
    </TodayCheckContext>
  );
}

/** Today's daily check and a way to set it, from the nearest provider. */
export function useTodayCheck(): TodayCheck {
  return use(TodayCheckContext);
}

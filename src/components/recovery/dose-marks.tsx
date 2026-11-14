"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import { StreakBadge } from "@/components/design/streak-badge";
import { doseStreak, manilaDay } from "@/lib/format/dates";
import type { Medication } from "@/lib/types/recovery";

/*
 * The demo saves nothing, so doses it marks live here, shared by the
 * medicine rows and the streak badge in the header: marking a dose there
 * grows the badge here. A signed-in owner's marks are saved and come
 * back through the page's own data, so this stays empty for them.
 */

type Marks = {
  marked: readonly string[];
  setMarked: (key: string, given: boolean) => void;
};

const DoseMarksContext = createContext<Marks>({
  marked: [],
  setMarked: () => {},
});

/** The key of one dose: its medicine and its time. */
export const doseKey = (medicationId: string, slot: string) =>
  `${medicationId} ${slot}`;

export function DoseMarksProvider({ children }: { children: ReactNode }) {
  const [marked, setAll] = useState<string[]>([]);
  const setMarked = (key: string, given: boolean) =>
    setAll((current) =>
      given
        ? [...current.filter((item) => item !== key), key]
        : current.filter((item) => item !== key),
    );
  return (
    <DoseMarksContext value={{ marked, setMarked }}>
      {children}
    </DoseMarksContext>
  );
}

export function useDoseMarks(): Marks {
  return useContext(DoseMarksContext);
}

/**
 * The dose streak as the araw badge: days in a row on which every
 * medicine running today had all its doses marked. Hidden at zero, and
 * when no medicine is running.
 */
export function DoseStreakBadge({
  medications,
  logs,
  nowIso,
}: {
  medications: readonly Medication[];
  logs: readonly { medicationId: string; scheduledFor: string }[];
  nowIso: string;
}) {
  const { marked } = useDoseMarks();
  const now = new Date(nowIso);
  const today = manilaDay(now);
  const running = medications.filter(
    (item) =>
      item.startOn <= today && (item.endOn === null || item.endOn >= today),
  );
  if (running.length === 0) return null;
  const streaks = running.map((medication) => {
    const saved = logs
      .filter((log) => log.medicationId === medication.id)
      .map((log) => log.scheduledFor);
    const known = new Set(saved.map((time) => Date.parse(time)));
    const prefix = `${medication.id} `;
    const local = marked
      .filter((key) => key.startsWith(prefix))
      .map((key) => key.slice(prefix.length))
      .filter((slot) => !known.has(Date.parse(slot)));
    return doseStreak([...saved, ...local], medication.doseTimes.length, now);
  });
  return (
    <StreakBadge days={Math.min(...streaks)} label="days of doses given" />
  );
}

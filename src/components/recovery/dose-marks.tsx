"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useTransition,
  type ReactNode,
} from "react";

import { logDose, undoDose } from "@/app/(app)/recovery/medicine-actions";
import { queueMoment } from "@/components/avatar/pet-moments";
import { StreakBadge } from "@/components/design/streak-badge";
import { useSound } from "@/components/design/use-sound";
import { doseStreak, manilaDay } from "@/lib/format/dates";
import type { Medication } from "@/lib/types/recovery";

/*
 * Doses are marked in two places, the week grid and the medicine rows,
 * and the streak badge in the header counts them. This holds what they
 * share: the doses the demo marked (it saves nothing, so they live here;
 * a signed-in owner's marks are saved and come back through the page's
 * own data) and the dose that was just given, so "Given!" shows once
 * whichever place marked it.
 */

type Marks = {
  marked: readonly string[];
  setMarked: (key: string, given: boolean) => void;
  /** The key of the dose just marked as given, for a moment. */
  justGiven: string | null;
  announce: (key: string | null) => void;
  /**
   * True while a mark is being saved. Shared, so the week grid and a
   * medicine row can't save the same dose at once.
   */
  saving: boolean;
  setSaving: (saving: boolean) => void;
};

const DoseMarksContext = createContext<Marks>({
  marked: [],
  setMarked: () => {},
  justGiven: null,
  announce: () => {},
  saving: false,
  setSaving: () => {},
});

// How long a dose counts as just given (its tick and araw play once).
const BANNER_MS = 2000;

/** The key of one dose: its medicine and its time. */
export const doseKey = (medicationId: string, slot: string) =>
  `${medicationId} ${slot}`;

export function DoseMarksProvider({
  petId,
  children,
}: {
  /** The pet the doses are for: it eats at home once one is given. */
  petId: string;
  children: ReactNode;
}) {
  const [marked, setAll] = useState<string[]>([]);
  const [justGiven, setJustGiven] = useState<string | null>(null);
  const announce = (key: string | null) => {
    setJustGiven(key);
    if (key) queueMoment(petId, "eat");
  };
  const [saving, setSaving] = useState(false);
  const setMarked = (key: string, given: boolean) =>
    setAll((current) =>
      given
        ? [...current.filter((item) => item !== key), key]
        : current.filter((item) => item !== key),
    );

  useEffect(() => {
    if (!justGiven) return;
    const timer = window.setTimeout(() => setJustGiven(null), BANNER_MS);
    return () => window.clearTimeout(timer);
  }, [justGiven]);

  return (
    <DoseMarksContext
      value={{ marked, setMarked, justGiven, announce, saving, setSaving }}
    >
      {children}
      {/* The tick pops where the owner tapped; screen readers hear it. */}
      <p aria-live="polite" className="sr-only">
        {justGiven ? "Given" : ""}
      </p>
    </DoseMarksContext>
  );
}

export function useDoseMarks(): Marks {
  return useContext(DoseMarksContext);
}

/**
 * Marks a dose as given, or undoes it. Owners' marks are saved and the
 * page reloads its data; the demo keeps them on this screen only.
 *
 * @param saving - True for a signed-in owner; false in the demo.
 * @returns `change(medicationId, slot, give)`, whether a save is under
 *   way, and what went wrong with the last one, if anything.
 */
export function useDoseMarking(saving: boolean) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const { setMarked, announce, saving: pending, setSaving } = useDoseMarks();
  const play = useSound();
  const [problem, setProblem] = useState<string | null>(null);

  function change(medicationId: string, slot: string, give: boolean) {
    const key = doseKey(medicationId, slot);
    setProblem(null);
    if (!saving) {
      setMarked(key, give);
      announce(give ? key : null);
      if (give) play("given");
      return;
    }
    if (pending) return;
    setSaving(true);
    startTransition(async () => {
      try {
        const dose = { medicationId, scheduledFor: slot };
        const result = await (give ? logDose(dose) : undoDose(dose)).catch(
          () => ({ error: "Check your connection and try again." }),
        );
        if (result) {
          setProblem(result.error);
          return;
        }
        announce(give ? key : null);
        if (give) play("given");
        router.refresh();
      } finally {
        setSaving(false);
      }
    });
  }

  return { pending, problem, change };
}

/**
 * Every dose marked as given: the saved ones plus, in the demo, the ones
 * marked on this screen.
 *
 * @param logs - The saved marks, from the page's data.
 * @param marked - The keys of the doses marked on this screen.
 */
export function givenDoses(
  logs: readonly { medicationId: string; scheduledFor: string }[],
  marked: readonly string[],
): { medicationId: string; scheduledFor: string }[] {
  const local = marked.map((key) => {
    const at = key.indexOf(" ");
    return { medicationId: key.slice(0, at), scheduledFor: key.slice(at + 1) };
  });
  return [...logs, ...local];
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
  sentence = false,
  className,
}: {
  /** Say it as "Doses given 3 days in a row" on a mango pill. */
  sentence?: boolean;
  medications: readonly Medication[];
  logs: readonly { medicationId: string; scheduledFor: string }[];
  nowIso: string;
  className?: string;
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
  const days = Math.min(...streaks);
  return (
    <StreakBadge
      days={days}
      label="of doses given"
      sentence={
        sentence
          ? `Doses given ${days} ${days === 1 ? "day" : "days"} in a row`
          : undefined
      }
      className={className}
    />
  );
}

"use client";

import { CircleAlert, Clock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { logDose, undoDose } from "@/app/(app)/recovery/medicine-actions";
import { Araw } from "@/components/design/reward-art";
import { Button } from "@/components/ui/button";
import { ConfirmBanner } from "@/components/ui/confirm-banner";
import { Tick } from "@/components/ui/option-card";
import { IconTile } from "@/components/ui/row";
import {
  formatDay,
  formatDayAndTime,
  formatFullDate,
  manilaDay,
} from "@/lib/format/dates";
import type { Medication } from "@/lib/types/recovery";
import { cn } from "@/lib/utils";

import { doseKey, useDoseMarks } from "./dose-marks";
import { RemoveMedicineButton } from "./remove-medicine-button";

// How long "Given!" stays up before it slides away.
const BANNER_MS = 2000;

/**
 * Today's doses of one prescribed medicine, one row each. "Mark as given"
 * turns into a tick with Undo beside it, the row's araw pulses once and
 * "Given!" rises from the bottom. A dose not marked yet gets a nudge,
 * never a sad pet. Owners' marks are saved (and can be undone); the
 * demo keeps them on this screen only, shared with the streak badge.
 */
export function DoseTracker({
  medication,
  logs,
  nowIso,
  saving,
}: {
  medication: Medication;
  /** The dose times already marked as given. */
  logs: readonly string[];
  /** The server's time, so the page and the streak agree on "today". */
  nowIso: string;
  /** True for a signed-in owner; false in the demo. */
  saving: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const { marked, setMarked } = useDoseMarks();
  const [problem, setProblem] = useState<string | null>(null);
  // The dose just marked: its araw pulses and "Given!" shows.
  const [justGiven, setJustGiven] = useState<string | null>(null);
  const now = new Date(nowIso);
  const today = manilaDay(now);
  const slots = [...medication.doseTimes]
    .sort()
    .map((time) => `${today}T${time}:00+08:00`);
  const logged = new Set(logs.map((time) => Date.parse(time)));
  const given = (slot: string) =>
    logged.has(Date.parse(slot)) ||
    marked.includes(doseKey(medication.id, slot));
  const active =
    medication.startOn <= today &&
    (medication.endOn === null || medication.endOn >= today);
  const notYet = active
    ? slots.filter((slot) => Date.parse(slot) < now.getTime() && !given(slot))
    : [];

  useEffect(() => {
    if (!justGiven) return;
    const timer = window.setTimeout(() => setJustGiven(null), BANNER_MS);
    return () => window.clearTimeout(timer);
  }, [justGiven]);

  function change(slot: string, give: boolean) {
    setProblem(null);
    if (!saving) {
      setMarked(doseKey(medication.id, slot), give);
      setJustGiven(give ? slot : null);
      return;
    }
    startTransition(async () => {
      const dose = { medicationId: medication.id, scheduledFor: slot };
      const result = await (give ? logDose(dose) : undoDose(dose)).catch(
        () => ({ error: "Check your connection and try again." }),
      );
      if (result) {
        setProblem(result.error);
        return;
      }
      setJustGiven(give ? slot : null);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="type-option text-ink">{medication.name}</p>
        <p className="mt-0.5 type-body">{medication.instructions}</p>
        <p className="mt-2 type-caption text-muted">
          Entered exactly as your vet prescribed. Pawgaling only reminds you; it
          never changes a dose.
        </p>
      </div>
      {active ? (
        <ul className="divide-y-2 divide-line overflow-hidden rounded-2xl border-2 border-line">
          {slots.map((slot) => {
            const done = given(slot);
            return (
              <li
                key={slot}
                className="flex min-h-16 flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5"
              >
                <IconTile tone={done ? "mango" : "cloud"}>
                  {done ? (
                    <Araw
                      key={justGiven === slot ? "pulse" : "still"}
                      className={cn(
                        "size-7!",
                        justGiven === slot &&
                          "animate-pulse-once reduce-motion:animate-none",
                      )}
                    />
                  ) : (
                    <Clock className="text-muted" />
                  )}
                </IconTile>
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] font-bold whitespace-nowrap text-ink">
                    {formatDayAndTime(slot, now).split(", ").at(-1)}
                  </span>
                  <span className="block type-caption text-muted">
                    {formatDay(slot, now)}
                  </span>
                </span>
                {done ? (
                  <span className="flex items-center gap-1">
                    <span className="inline-flex h-10 items-center gap-1.5 rounded-full bg-calamansi-tint px-3 text-[15px] font-extrabold text-calamansi-ink">
                      <Tick className="size-5 animate-pop-in reduce-motion:animate-fade-in" />
                      Given
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={pending}
                      onClick={() => change(slot, false)}
                    >
                      Undo
                    </Button>
                  </span>
                ) : (
                  <Button
                    size="sm"
                    variant="success"
                    disabled={pending}
                    onClick={() => change(slot, true)}
                  >
                    Mark as given
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="type-body">
          {medication.startOn > today
            ? `Starts ${formatFullDate(medication.startOn)}.`
            : `Finished ${formatFullDate(medication.endOn ?? today)}.`}
        </p>
      )}
      {notYet.length > 0 && (
        <p className="type-body">
          {notYet.length === 1
            ? "One dose today isn't marked yet."
            : `${notYet.length} doses today aren't marked yet.`}{" "}
          If you gave it, mark it here. If you missed it, ask your vet what to
          do; Pawgaling can&apos;t tell you.
        </p>
      )}
      {problem && (
        <p role="alert" className="flex gap-2 type-body">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          {problem}
        </p>
      )}
      {saving && (
        <div>
          <RemoveMedicineButton
            medicationId={medication.id}
            name={medication.name}
          />
        </div>
      )}
      <ConfirmBanner message={justGiven ? "Given!" : null} />
    </div>
  );
}

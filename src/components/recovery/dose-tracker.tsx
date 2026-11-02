"use client";

import { CircleAlert, CircleCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { logDose, undoDose } from "@/app/(app)/recovery/medicine-actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  doseStreak,
  formatDayAndTime,
  formatFullDate,
  manilaDay,
} from "@/lib/format/dates";
import type { Medication } from "@/lib/types/recovery";

import { RemoveMedicineButton } from "./remove-medicine-button";

/**
 * Today's doses of one prescribed medicine, with a gentle streak. A dose
 * not marked yet gets a nudge, never a sad pet. Owners' marks are saved
 * (and can be undone); the demo keeps them on this screen only.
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
  const [marked, setMarked] = useState<string[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const now = new Date(nowIso);
  const today = manilaDay(now);
  const slots = [...medication.doseTimes]
    .sort()
    .map((time) => `${today}T${time}:00+08:00`);
  const logged = new Set(logs.map((time) => Date.parse(time)));
  const given = (slot: string) =>
    logged.has(Date.parse(slot)) || marked.includes(slot);
  const streak = doseStreak(
    [...logs, ...marked.filter((slot) => !logged.has(Date.parse(slot)))],
    medication.doseTimes.length,
    now,
  );
  const active =
    medication.startOn <= today &&
    (medication.endOn === null || medication.endOn >= today);
  const notYet = active
    ? slots.filter((slot) => Date.parse(slot) < now.getTime() && !given(slot))
    : [];

  function change(slot: string, give: boolean) {
    setProblem(null);
    if (!saving) {
      setMarked((current) =>
        give ? [...current, slot] : current.filter((item) => item !== slot),
      );
      return;
    }
    startTransition(async () => {
      const dose = { medicationId: medication.id, scheduledFor: slot };
      const result = await (give ? logDose(dose) : undoDose(dose)).catch(
        () => ({ error: "Check your connection and try again." }),
      );
      if (result) setProblem(result.error);
      else router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{medication.name}</CardTitle>
        <CardDescription>{medication.instructions}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground">
          Entered exactly as your vet prescribed. Pawgaling only reminds you; it
          never changes a dose.
        </p>
        {active ? (
          <ul className="flex flex-col gap-3">
            {slots.map((slot) => (
              <li
                key={slot}
                className="flex items-center justify-between gap-3"
              >
                <span className="font-extrabold">
                  {formatDayAndTime(slot, now)}
                </span>
                {given(slot) ? (
                  <span className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-xl bg-calamansi px-3 py-1 font-extrabold text-ink">
                      <CircleCheck aria-hidden className="size-4" /> Given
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
                    disabled={pending}
                    onClick={() => change(slot, true)}
                  >
                    Mark as given
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p>
            {medication.startOn > today
              ? `Starts ${formatFullDate(medication.startOn)}.`
              : `Finished ${formatFullDate(medication.endOn ?? today)}.`}
          </p>
        )}
        {notYet.length > 0 && (
          <p>
            {notYet.length === 1
              ? "One dose today isn't marked yet."
              : `${notYet.length} doses today aren't marked yet.`}{" "}
            If you gave it, mark it here. If you missed it, ask your vet what to
            do; Pawgaling can&apos;t tell you.
          </p>
        )}
        {problem && (
          <p role="alert" className="flex gap-2">
            <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
            {problem}
          </p>
        )}
        <p aria-live="polite" className="text-lg font-extrabold">
          {streak === 0 ? "Start your streak today." : `${streak}-day streak`}
        </p>
      </CardContent>
      {saving && (
        <CardFooter>
          <RemoveMedicineButton
            medicationId={medication.id}
            name={medication.name}
          />
        </CardFooter>
      )}
    </Card>
  );
}

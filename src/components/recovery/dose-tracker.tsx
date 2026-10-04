"use client";

import { CircleCheck } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { doseStreak, formatDayAndTime, manilaDay } from "@/lib/format/dates";
import type { Medication } from "@/lib/types/recovery";

/**
 * Today's doses of one prescribed medicine, with a gentle streak. Marking
 * a dose is kept on this screen only until dose logs are saved.
 */
export function DoseTracker({
  medication,
  givenAt,
  nowIso,
}: {
  medication: Medication;
  givenAt: readonly string[];
  /** The server's time, so the page and the streak agree on "today". */
  nowIso: string;
}) {
  const now = new Date(nowIso);
  const today = manilaDay(now);
  const loggedToday = givenAt.filter(
    (time) => manilaDay(time) === today,
  ).length;
  const [marked, setMarked] = useState<string[]>([]);
  const streak = doseStreak(
    [...givenAt, ...marked.map(() => nowIso)],
    medication.doseTimes.length,
    now,
  );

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
        <ul className="flex flex-col gap-3">
          {medication.doseTimes.map((time, index) => {
            const given = index < loggedToday || marked.includes(time);
            return (
              <li
                key={time}
                className="flex items-center justify-between gap-3"
              >
                <span className="font-extrabold">
                  {formatDayAndTime(`${today}T${time}:00+08:00`, now)}
                </span>
                {given ? (
                  <span className="inline-flex items-center gap-1 rounded-xl bg-calamansi px-3 py-1 font-extrabold text-ink">
                    <CircleCheck aria-hidden className="size-4" /> Given
                  </span>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => setMarked([...marked, time])}
                  >
                    Mark as given
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
        <p aria-live="polite" className="text-lg font-extrabold">
          {streak === 0 ? "Start your streak today." : `${streak}-day streak`}
        </p>
      </CardContent>
    </Card>
  );
}

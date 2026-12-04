"use client";

import { Check, CircleAlert, Clock, Pill } from "lucide-react";

import { Araw } from "@/components/design/reward-art";
import { useLambing } from "@/components/lambing/look-context";
import { ROW_BUTTON, RowText, Tile } from "@/components/lambing/rows";
import { Button } from "@/components/ui/button";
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

import { doseKey, useDoseMarking, useDoseMarks } from "./dose-marks";
import { RemoveMedicineButton } from "./remove-medicine-button";

/**
 * One prescribed medicine, exactly as the owner entered it, with today's
 * doses one row each. "Mark as given" (a quiet button, so it never
 * competes with Check in) turns into a "Given" pill whose tick pops, with
 * Undo beside it, and the row's araw pulses once: the reward happens
 * where the owner tapped. A
 * dose not marked yet gets a nudge, never a sad pet. Owners' marks are
 * saved (and can be undone); the demo keeps them on this screen only,
 * shared with the week grid and the streak badge: a dose can be marked
 * here, by its labelled button, or on today's circle in the grid.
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
  // The dose just marked: its araw pulses while "Given!" shows.
  const { marked, justGiven } = useDoseMarks();
  const { pending, problem, change } = useDoseMarking(saving);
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
  const lambing = useLambing() !== null;
  const clock = (slot: string) =>
    formatDayAndTime(slot, now).split(", ").at(-1) ?? "";

  // The new look: the medicine as one row of the panel's list, and a row
  // per dose today with its button. The panel says once, under every
  // medicine, that doses are entered exactly as prescribed.
  if (lambing) {
    return (
      <div className="flex flex-col gap-2">
        <ul className="divide-y-[1.5px] divide-paper-line overflow-hidden rounded-[20px] border-[1.5px] border-paper-line">
          <li className="flex min-h-[68px] items-center gap-3.5 px-4 py-3.5">
            <Tile tone="ube">
              <Pill />
            </Tile>
            <RowText
              title={medication.name}
              detail={`${medication.instructions} · ${[...medication.doseTimes]
                .sort()
                .map((time) => clock(`${today}T${time}:00+08:00`))
                .join(", ")}`}
            />
          </li>
          {active ? (
            slots.map((slot) => {
              const done = given(slot);
              const fresh = justGiven === doseKey(medication.id, slot);
              return (
                <li
                  key={slot}
                  className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-2.5"
                >
                  <span className="text-[14px] font-bold text-paper-muted">
                    {formatDayAndTime(slot, now)}
                  </span>
                  {done ? (
                    <span className="flex items-center gap-1">
                      <span className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-calamansi-tint px-3 font-heading text-[15px] font-semibold text-calamansi-ink">
                        <Tick
                          className={cn(
                            "size-5",
                            fresh &&
                              "animate-pop-in reduce-motion:animate-fade-in",
                          )}
                        />
                        Given
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={pending}
                        onClick={() => change(medication.id, slot, false)}
                      >
                        Undo
                      </Button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => change(medication.id, slot, true)}
                      className={ROW_BUTTON}
                    >
                      <Check aria-hidden className="size-4 stroke-[2.6]" />
                      Mark as given
                      {/* The name starts with the words shown, so voice
                          control finds the button by what it says. */}
                      <span className="sr-only">
                        : the {clock(slot)} dose of {medication.name}
                      </span>
                    </button>
                  )}
                </li>
              );
            })
          ) : (
            <li className="px-4 py-3.5 text-[14px] font-bold text-paper-muted">
              {medication.startOn > today
                ? `Starts ${formatFullDate(medication.startOn)}.`
                : `Finished ${formatFullDate(medication.endOn ?? today)}.`}
            </li>
          )}
        </ul>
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
      </div>
    );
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
        <ul className="divide-y divide-line overflow-hidden surface">
          {slots.map((slot) => {
            const done = given(slot);
            const fresh = justGiven === doseKey(medication.id, slot);
            return (
              <li
                key={slot}
                className="flex min-h-16 flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3"
              >
                <IconTile tone={done ? "mango" : "cloud"}>
                  {done ? (
                    <Araw
                      key={fresh ? "pulse" : "still"}
                      className={cn(
                        "size-7!",
                        fresh &&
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
                      <Tick
                        className={cn(
                          "size-5",
                          fresh &&
                            "animate-pop-in reduce-motion:animate-fade-in",
                        )}
                      />
                      Given
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={pending}
                      onClick={() => change(medication.id, slot, false)}
                    >
                      Undo
                    </Button>
                  </span>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={pending}
                    onClick={() => change(medication.id, slot, true)}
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
    </div>
  );
}

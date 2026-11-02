"use client";

import { CircleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { startPlan } from "@/app/(app)/recovery/actions";
import { Button } from "@/components/ui/button";
import { ChoicePills } from "@/components/ui/choice-pills";
import { formatDayAndTime } from "@/lib/format/dates";
import {
  CHECK_IN_DAYS,
  checkInTimes,
  type CheckInSchedule,
} from "@/lib/recovery/schedule";

const FREQUENCY = [
  { value: "daily", label: "Once a day" },
  { value: "twice_daily", label: "Twice a day" },
  { value: "every_other_day", label: "Every other day" },
] as const;
const TIME_OF_DAY = [
  { value: "morning", label: "Morning (9:00 AM)" },
  { value: "evening", label: "Evening (6:00 PM)" },
] as const;
const DAYS = CHECK_IN_DAYS.map((days) => ({
  value: days,
  label: days === 7 ? "1 week" : days === 14 ? "2 weeks" : `${days} days`,
}));

/**
 * Starts a recovery plan from a check's result: a name, the signs to
 * watch for (from the result), and when to check in. Each check-in gets
 * a reminder by email, and by push when it's on.
 */
export function StartPlanForm({
  checkId,
  petName,
  defaultTitle,
  watchFor,
  followUpHours,
}: {
  checkId: string;
  petName: string;
  defaultTitle: string;
  watchFor: readonly string[];
  /** When the result said to check in again, for the first check-in. */
  followUpHours: number;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(defaultTitle);
  const [schedule, setSchedule] = useState<CheckInSchedule>({
    frequency: "daily",
    timeOfDay: "morning",
    days: 5,
  });
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const times = checkInTimes(schedule, followUpHours, new Date());
  const set = (changes: Partial<CheckInSchedule>) =>
    setSchedule((current) => ({ ...current, ...changes }));

  async function submit() {
    setSaving(true);
    setProblem(null);
    const result = await startPlan({ checkId, title, schedule }).catch(() => ({
      error: "We couldn't start the plan. Check your connection and try again.",
    }));
    if ("error" in result) {
      setProblem(result.error);
      setSaving(false);
      return;
    }
    router.push(`/recovery?pet=${result.petId}`);
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <label className="flex flex-col gap-2 font-extrabold">
        What&apos;s {petName} recovering from?
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
          maxLength={80}
          placeholder="e.g. Limping, back left leg"
          className="rounded-2xl border-2 border-input bg-card p-3 font-normal outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
        />
      </label>

      <section aria-labelledby="watch-for">
        <h2 id="watch-for" className="font-extrabold">
          Each check-in asks about these. See a vet if:
        </h2>
        <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
          {watchFor.map((sign) => (
            <li key={sign}>{sign}</li>
          ))}
        </ul>
      </section>

      <ChoicePills
        legend="How often should we check in?"
        name="frequency"
        options={FREQUENCY}
        value={schedule.frequency}
        onChange={(frequency) => set({ frequency })}
      />
      {schedule.frequency !== "twice_daily" && (
        <ChoicePills
          legend="At what time?"
          name="time-of-day"
          options={TIME_OF_DAY}
          value={schedule.timeOfDay}
          onChange={(timeOfDay) => set({ timeOfDay })}
        />
      )}
      <ChoicePills
        legend="For how long?"
        name="days"
        options={DAYS}
        value={schedule.days}
        onChange={(days) => set({ days })}
      />

      <p aria-live="polite" className="text-lg">
        {times.length} check-ins. The first is{" "}
        <span className="font-extrabold">
          {formatDayAndTime(times[0], new Date())}
        </span>
        , with a reminder each time.
      </p>

      {problem && (
        <p role="alert" className="flex gap-2">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          {problem}
        </p>
      )}
      <Button type="submit" size="lg" disabled={saving || !title.trim()}>
        {saving ? "Starting the plan…" : "Start the plan"}
      </Button>
    </form>
  );
}

"use client";

import { CircleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { startPlan } from "@/app/(app)/recovery/actions";
import { PawLoader } from "@/components/design/paw-loader";
import { FlowQuestion, FlowShell } from "@/components/shell/flow-shell";
import { Button } from "@/components/ui/button";
import { ChoicePills } from "@/components/ui/choice-pills";
import { FIELD, FIELD_LABEL } from "@/components/ui/field";
import { useLanguage } from "@/lib/copy/language-provider";
import { touches } from "@/lib/copy/touches";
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

const FORM = "start-plan";

/**
 * Starts a recovery plan from a check's result, in the flow shell: a
 * name, the signs to watch for (from the result), and when to check in.
 * Each check-in gets a reminder by email, and by push when it's on.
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
  const language = useLanguage();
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
    <FlowShell
      closeHref={`/check/${checkId}`}
      closeLabel="Close"
      footer={
        <Button
          type="submit"
          form={FORM}
          size="lg"
          disabled={saving || !title.trim()}
        >
          {saving ? (
            <PawLoader label="Starting the plan…" tone="white" />
          ) : (
            "Start the plan"
          )}
        </Button>
      }
    >
      <FlowQuestion
        stepKey="plan"
        title={touches.getWell(language, petName)}
        description="A recovery plan checks in on how it's going, with a reminder each time."
      >
        <form
          id={FORM}
          className="flex flex-col gap-7"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <label className="block">
            <span className={FIELD_LABEL}>
              What&apos;s {petName} recovering from?
            </span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
              maxLength={80}
              placeholder="e.g. Limping, back left leg"
              className={FIELD}
            />
          </label>

          <section
            aria-labelledby="watch-for"
            className="rounded-card border-2 border-line bg-snow p-5"
          >
            <h2 id="watch-for" className="type-option text-ink">
              Each check-in asks about these. See a vet if:
            </h2>
            <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 type-body marker:text-muted">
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

          <p
            aria-live="polite"
            className="rounded-2xl bg-sky-tint px-4 py-3 text-[17px] font-semibold text-sky-ink"
          >
            {times.length} check-ins. The first is{" "}
            <span className="font-extrabold">
              {formatDayAndTime(times[0], new Date())}
            </span>
            , with a reminder each time.
          </p>

          {problem && (
            <p role="alert" className="flex gap-2 type-body">
              <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
              {problem}
            </p>
          )}
        </form>
      </FlowQuestion>
    </FlowShell>
  );
}

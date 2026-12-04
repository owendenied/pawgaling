import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  ChevronLeft,
  Minus,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

import { AskPanel } from "@/components/ask/ask-panel";
import { ScreenMood } from "@/components/design/screen-mood";
import { UrgencyNote } from "@/components/design/urgency-note";
import { DoseStreakBadge } from "@/components/recovery/dose-marks";
import { DoseTracker } from "@/components/recovery/dose-tracker";
import { DoseWeek } from "@/components/recovery/dose-week";
import {
  AllBetterDialog,
  StopPlanButton,
} from "@/components/recovery/end-plan-buttons";
import { ThenAndNow } from "@/components/recovery/then-and-now";
import type {
  Timeline,
  TimelineStop,
  Trend,
} from "@/components/recovery/timeline-model";
import { buttonVariants } from "@/components/ui/button";
import { formatDay, formatDayAndTime, manilaDay } from "@/lib/format/dates";
import type {
  DoseLog,
  CheckIn,
  Medication,
  RecoveryPlan,
} from "@/lib/types/recovery";
import { cn } from "@/lib/utils";

import { Panel, PANEL_SECTION, PANEL_TITLE } from "./panel";
import { PlaceStage } from "./place-stage";

const TREND_ICON: Record<Trend, LucideIcon> = {
  better: ArrowUp,
  same: Minus,
  worse: ArrowDown,
};

const LINK =
  "shrink-0 rounded-md text-[14px] font-extrabold text-ube-ink underline decoration-ube-tint-edge decoration-2 underline-offset-4 outline-hidden hover:decoration-ube-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid";

const FOCUS =
  "outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid";

/** A section of the panel under its own hairline. */
function Part({
  id,
  title,
  end,
  children,
}: {
  id: string;
  title: string;
  end?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="py-7">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={id} className={PANEL_SECTION}>
          {title}
        </h2>
        {end}
      </div>
      {children}
    </section>
  );
}

type TimelineItem =
  { kind: "stop"; stop: TimelineStop; today: boolean } | { kind: "today" };

/** The plan's stops in order, with today's place among them. */
function withToday(timeline: Timeline): TimelineItem[] {
  const items: TimelineItem[] = [];
  let placed = false;
  for (const stop of timeline.stops) {
    if (!placed && stop.day === timeline.today.day && stop.state !== "done") {
      items.push({ kind: "stop", stop, today: true });
      placed = true;
      continue;
    }
    if (!placed && stop.day > timeline.today.day) {
      items.push({ kind: "today" });
      placed = true;
    }
    items.push({ kind: "stop", stop, today: false });
  }
  if (!placed) items.push({ kind: "today" });
  return items;
}

function Marker({ item }: { item: TimelineItem }) {
  const base =
    "relative z-10 flex size-[30px] shrink-0 items-center justify-center rounded-full [&_svg]:size-4 [&_svg]:stroke-[2.6]";
  if (item.kind === "today" || (item.today && item.stop.state !== "done")) {
    return (
      <span className={cn(base, "bg-snow shadow-[0_0_0_3px_var(--color-ube)]")}>
        <span className="size-2.5 rounded-full bg-ube" />
      </span>
    );
  }
  const { stop } = item;
  if (stop.state === "done") {
    const Icon =
      stop.kind === "start" || !stop.trend ? Check : TREND_ICON[stop.trend];
    return (
      <span className={cn(base, "bg-ube text-white")}>
        <Icon aria-hidden />
      </span>
    );
  }
  return (
    <span
      className={cn(
        base,
        "bg-snow text-paper-faint shadow-[inset_0_0_0_2px_var(--color-paper-line)]",
      )}
    >
      {stop.state === "skipped" ? (
        <X aria-hidden />
      ) : (
        <CalendarDays aria-hidden className="size-[15px]!" />
      )}
    </span>
  );
}

/**
 * The healing timeline, top to bottom: the day it started, each check-in
 * (done ones with their trend, opening their result), today, and the
 * days ahead with when they open. The line is ube up to today.
 */
function Timeline({
  timeline,
  checkIns,
  plan,
  todayNote,
  now,
}: {
  timeline: Timeline;
  checkIns: readonly CheckIn[];
  plan: RecoveryPlan;
  todayNote: string;
  now: Date;
}) {
  const items = withToday(timeline);
  const todayAt = items.findIndex(
    (item) => item.kind === "today" || item.today,
  );
  const share = items.length > 1 ? todayAt / (items.length - 1) : 1;
  const dueAt = new Map(checkIns.map((item) => [item.id, item.dueAt]));

  return (
    <ol
      aria-label="Healing timeline"
      className="relative mt-4 flex flex-col gap-[18px] pl-1"
    >
      {/* The line: ube up to today, a hairline after. */}
      <span
        aria-hidden
        className="absolute top-3.5 bottom-3.5 left-[18px] w-[3px] rounded-full"
        style={{
          background: `linear-gradient(var(--color-ube) 0 ${share * 100}%, var(--color-paper-line) ${share * 100}%)`,
        }}
      />
      {items.map((item) => {
        if (item.kind === "today") {
          return (
            <li key="today" aria-current="step" className="flex gap-3.5">
              <Marker item={item} />
              <p className="pt-0.5">
                <b className="block font-extrabold text-ink">
                  Day {timeline.today.day} · Today
                </b>
                <span className="block text-[13.5px] font-bold text-paper-muted">
                  {todayNote}
                </span>
              </p>
            </li>
          );
        }
        const { stop, today } = item;
        const title =
          stop.kind === "start"
            ? `Day ${stop.day} · Started`
            : today
              ? `Day ${stop.day} · Today`
              : stop.state === "done" && stop.caption
                ? `Day ${stop.day} · ${stop.caption}`
                : stop.state === "skipped"
                  ? `Day ${stop.day} · Skipped`
                  : `Day ${stop.day} · Check-in`;
        const due = dueAt.get(stop.key);
        const detail =
          stop.kind === "start"
            ? `${formatDay(plan.startedOn, now)} · ${plan.sourceCheckId ? "the first check" : "the plan started"}`
            : stop.state === "done"
              ? "Check-in done · see what changed"
              : today
                ? `Check-in${due ? ` due ${formatDayAndTime(due, now).split(", ").at(-1)}` : " today"} · ${todayNote}`
                : due
                  ? formatDayAndTime(due, now)
                  : stop.label;
        const body = (
          <>
            <Marker item={item} />
            <p className="pt-0.5">
              <b className="block font-extrabold text-ink">{title}</b>
              <span className="block text-[13.5px] font-bold text-paper-muted">
                {detail}
              </span>
            </p>
          </>
        );
        return (
          <li
            key={stop.key}
            aria-current={today ? "step" : undefined}
            aria-label={stop.name}
          >
            {stop.href && stop.state === "done" ? (
              <Link
                href={stop.href}
                className={cn("flex gap-3.5 rounded-xl", FOCUS)}
              >
                {body}
              </Link>
            ) : (
              <div className="flex gap-3.5">{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** How many of today's doses are still to mark, said plainly. */
function dosesLeft(
  medications: readonly Medication[],
  logs: readonly DoseLog[],
  now: Date,
): string {
  const today = manilaDay(now);
  const given = new Set(
    logs.map((log) => `${log.medicationId} ${Date.parse(log.scheduledFor)}`),
  );
  const left = medications
    .filter(
      (item) =>
        item.startOn <= today && (item.endOn === null || item.endOn >= today),
    )
    .flatMap((item) =>
      item.doseTimes.map(
        (time) => `${item.id} ${Date.parse(`${today}T${time}:00+08:00`)}`,
      ),
    )
    .filter((key) => !given.has(key)).length;
  if (left === 0)
    return medications.length ? "Every dose marked" : "Rest and watch";
  return left === 1 ? "One dose to mark" : `${left} doses to mark`;
}

/**
 * The recovery plan in the new look: the pet on its stage, and the plan
 * in the panel. First what to do now (the urgency with the next check-in,
 * one button, the dose streak), then, each under a hairline, the healing
 * timeline, then-and-now clips, this week's doses, the medicines exactly
 * as the vet wrote them, the "See a vet if" signs in full, Ask, and the
 * way to finish.
 */
export function RecoveryView({
  title,
  pet,
  plan,
  timeline,
  checkIns,
  medications,
  logs,
  nowIso,
  saving,
  thenAndNow,
  ask,
}: {
  title: string;
  pet: { id: string; name: string };
  plan: RecoveryPlan;
  timeline: Timeline;
  checkIns: readonly CheckIn[];
  medications: readonly Medication[];
  logs: readonly DoseLog[];
  nowIso: string;
  saving: boolean;
  thenAndNow: Omit<ComponentProps<typeof ThenAndNow>, "className"> | null;
  ask: ComponentProps<typeof AskPanel>;
}) {
  const now = new Date(nowIso);
  const { nextUp } = timeline;
  const ending = { planId: plan.id, petId: pet.id, petName: pet.name, saving };
  // An owner's scheduled check-in stays locked until its time.
  const locked = nextUp.kind === "check-in" && saving && !nextUp.late;
  const note =
    nextUp.kind === "check-in"
      ? locked
        ? `${nextUp.title} · opens ${nextUp.when}`
        : nextUp.late
          ? `${nextUp.title} was due ${nextUp.when}. Do it when you can.`
          : `${nextUp.title} · ${nextUp.when}`
      : "Every check-in is done.";
  const since = formatDay(plan.startedOn, now);

  return (
    <ScreenMood mood="petWorld" className="flex flex-col">
      <div className="shrink-0 lg:mr-(--stage-inset) lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:pb-28">
        <PlaceStage size="full" />
      </div>
      <Panel as="section" labelledBy="recovery-title">
        <div className="flex items-center justify-between gap-3">
          <Link
            href={`/home?pet=${pet.id}`}
            className={cn(
              "-ml-1.5 inline-flex items-center gap-1 rounded-lg font-heading text-[16px] font-semibold text-ube-ink",
              FOCUS,
            )}
          >
            <ChevronLeft aria-hidden className="size-[22px] stroke-[2.4]" />
            Today
          </Link>
          <span className="text-[14px] font-bold text-paper-muted tabular-nums">
            {timeline.summary}
          </span>
        </div>
        <h1 id="recovery-title" className={cn(PANEL_TITLE, "mt-[18px]")}>
          {title}
        </h1>
        <p className="mt-1.5 text-[14px] font-bold text-paper-muted">
          {plan.title} · since{" "}
          {since === "Today" || since === "Yesterday"
            ? since.toLowerCase()
            : since}
        </p>
        <UrgencyNote
          urgency={plan.urgency}
          detail={note}
          className="mt-[18px]"
        />
        {nextUp.kind === "check-in" ? (
          locked ? (
            <p className="mt-4 text-center">
              <Link href={`/check?pet=${pet.id}`} className={LINK}>
                Worried now? Start a check
              </Link>
            </p>
          ) : (
            <Link
              href={nextUp.href}
              className={buttonVariants({
                size: "lg",
                className: "mt-4 w-full",
              })}
            >
              Check in now
            </Link>
          )
        ) : (
          <AllBetterDialog
            {...ending}
            render={
              <button
                type="button"
                className={buttonVariants({
                  size: "lg",
                  variant: "success",
                  className: "mt-4 w-full",
                })}
              />
            }
          >
            All better
          </AllBetterDialog>
        )}
        <DoseStreakBadge
          medications={medications}
          logs={logs}
          nowIso={nowIso}
          sentence
          className="mt-3.5"
        />

        <div className="mt-7 divide-y-[1.5px] divide-paper-line border-t-[1.5px] border-paper-line [&>*:last-child]:pb-0">
          <Part id="healing" title="Healing timeline">
            <Timeline
              timeline={timeline}
              checkIns={checkIns}
              plan={plan}
              todayNote={dosesLeft(medications, logs, now)}
              now={now}
            />
          </Part>

          {thenAndNow && (
            <div className="py-7">
              <ThenAndNow {...thenAndNow} />
            </div>
          )}

          {medications.length > 0 && (
            <div className="py-7">
              <DoseWeek
                medications={medications}
                logs={logs}
                nowIso={nowIso}
                saving={saving}
              />
            </div>
          )}

          <Part
            id="medicines"
            title="Medicines from your vet"
            end={
              saving ? (
                <Link
                  href={`/recovery/medicines/new?pet=${pet.id}`}
                  className={LINK}
                >
                  Add
                </Link>
              ) : undefined
            }
          >
            {medications.length === 0 ? (
              <p className="mt-3 type-body">
                If your vet prescribed a medicine, add it here for dose
                reminders and a streak.
              </p>
            ) : (
              <div className="mt-3.5 flex flex-col gap-3.5">
                {medications.map((medication) => (
                  <DoseTracker
                    key={medication.id}
                    medication={medication}
                    logs={logs
                      .filter((log) => log.medicationId === medication.id)
                      .map((log) => log.scheduledFor)}
                    nowIso={nowIso}
                    saving={saving}
                  />
                ))}
                <p className="text-[13px] leading-normal font-bold text-paper-muted">
                  Entered exactly as your vet prescribed. Pawgaling only reminds
                  you; it never changes a dose. Missed one? Ask your vet what to
                  do.
                </p>
              </div>
            )}
          </Part>

          {/* Safety content: always shown in full, never folded away. */}
          <Part
            id="watch-for"
            title={
              plan.urgency === "monitor" ? "See a vet if" : "Go to a vet now if"
            }
          >
            <ul className="mt-3 flex flex-col gap-2.5">
              {plan.watchFor.map((sign) => (
                <li
                  key={sign}
                  className="flex gap-3 text-[16px] leading-[1.45] text-ink-soft before:mt-[9px] before:size-[7px] before:shrink-0 before:rounded-full before:bg-ink"
                >
                  {sign}
                </li>
              ))}
            </ul>
          </Part>

          <div className="py-7">
            <AskPanel {...ask} />
          </div>

          {/* Once every check-in is done, "All better" above says it. */}
          <div className="flex flex-col items-center gap-2 py-7 empty:hidden">
            {nextUp.kind === "check-in" && (
              <AllBetterDialog
                {...ending}
                render={
                  <button
                    type="button"
                    className={buttonVariants({
                      variant: "outline",
                      size: "lg",
                      className:
                        "w-full border-paper-line text-ink [--edge:var(--color-paper-line)]",
                    })}
                  />
                }
              >
                Mark the recovery as done
              </AllBetterDialog>
            )}
            {saving && <StopPlanButton {...ending} />}
          </div>
        </div>
      </Panel>
    </ScreenMood>
  );
}

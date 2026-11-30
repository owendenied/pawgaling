import Link from "next/link";

import { CalendarIcon } from "@/components/icons/place-icons";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tick } from "@/components/ui/option-card";
import { cn } from "@/lib/utils";

import { AllBetterDialog } from "./end-plan-buttons";
import type { NextUp } from "./timeline-model";

/**
 * The recovery screen's one main action. While a check-in is open it
 * names it, says when it was due ("was due", never "missed") and offers
 * "Check in". An owner's check-in that hasn't opened yet says when it
 * opens instead, with a quiet way to start a symptom check now (the
 * server keeps scheduled check-ins locked until their time; the demo can
 * check in any time). Once every check-in is answered it offers "All
 * better", which asks before ending the plan.
 */
export function NextUpCard({
  nextUp,
  plan,
  className,
}: {
  nextUp: NextUp;
  plan: { planId: string; petId: string; petName: string; saving: boolean };
  className?: string;
}) {
  const action = "w-full sm:w-auto sm:min-w-44";
  // `late` means its time has come: an owner can answer it from then on.
  const locked = nextUp.kind === "check-in" && plan.saving && !nextUp.late;

  return (
    <section
      aria-labelledby="next-up"
      className={cn(
        "flex flex-col gap-4 surface p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 md:p-6",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-4">
        <span
          aria-hidden
          className={cn(
            "flex size-14 shrink-0 items-center justify-center rounded-2xl",
            nextUp.kind === "check-in"
              ? "bg-ube text-white"
              : "bg-calamansi text-ink",
          )}
        >
          {nextUp.kind === "check-in" ? (
            <CalendarIcon className="size-7" />
          ) : (
            <Tick className="size-6" />
          )}
        </span>
        <div className="min-w-0">
          {nextUp.kind === "check-in" ? (
            <>
              <h2 id="next-up" className="type-section text-ink">
                {nextUp.title}
              </h2>
              <p className="mt-0.5 type-body">
                {locked
                  ? `Opens ${nextUp.when}`
                  : nextUp.late
                    ? `Was due ${nextUp.when}. Do it when you can.`
                    : nextUp.when}
              </p>
            </>
          ) : (
            <>
              <h2 id="next-up" className="type-section text-ink">
                Every check-in is done
              </h2>
              <p className="mt-0.5 type-body">
                When {plan.petName} is back to normal, mark the recovery as
                done.
              </p>
            </>
          )}
        </div>
      </div>
      {nextUp.kind === "check-in" ? (
        locked ? (
          <Link
            href={`/check?pet=${plan.petId}`}
            className="shrink-0 self-start rounded-lg py-1 text-[15px] font-bold text-ube-ink underline-offset-4 outline-hidden hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid sm:self-center"
          >
            Worried now? Start a check
          </Link>
        ) : (
          <Link
            href={nextUp.href}
            className={buttonVariants({ size: "lg", className: action })}
          >
            Check in
          </Link>
        )
      ) : (
        <AllBetterDialog
          {...plan}
          render={<Button variant="success" size="lg" className={action} />}
        >
          All better
        </AllBetterDialog>
      )}
    </section>
  );
}

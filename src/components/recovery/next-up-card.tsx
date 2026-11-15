import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { AllBetterDialog } from "./end-plan-buttons";
import type { NextUp } from "./timeline-model";

/**
 * The recovery screen's one main action. While a check-in is open it
 * names it, says when it's due and offers "Check in" (early is fine; a
 * late one "was due", never "missed"). Once every check-in is answered
 * it offers "All better", which asks before ending the plan.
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
  return (
    <section
      aria-labelledby="next-up"
      className={cn(
        "flex flex-col gap-4 rounded-card bg-ube-tint p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-5",
        className,
      )}
    >
      <div className="min-w-0">
        <h2 id="next-up" className="type-caption font-extrabold text-ube-ink">
          Next up
        </h2>
        {nextUp.kind === "check-in" ? (
          <>
            <p className="type-section text-ink">{nextUp.title}</p>
            <p className="type-body">
              {nextUp.late ? `Was due ${nextUp.when}` : nextUp.when}
            </p>
          </>
        ) : (
          <>
            <p className="type-section text-ink">Every check-in is done</p>
            <p className="type-body">
              When {plan.petName} is back to normal, mark the recovery as done.
            </p>
          </>
        )}
      </div>
      {nextUp.kind === "check-in" ? (
        <Link
          href={nextUp.href}
          className={buttonVariants({ size: "lg", className: action })}
        >
          Check in
        </Link>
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

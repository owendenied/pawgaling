import { ResultDisclaimer } from "@/components/check/result-disclaimer";
import { UrgencyBadge } from "@/components/design/urgency-badge";
import type { SafetyScenario } from "@/lib/safety/scenarios";

import { STAGE_COPY, StageNumber, StageStatusChip } from "./safety-stages";

/**
 * One case on the safety page: what went in, what each stage did, and
 * what the owner would see. The stages fade in one after another, the
 * way they run (opacity only, as befits the results mood; all at once
 * with reduced motion). The list is keyed by case, so picking another
 * case plays it again.
 */
export function ScenarioView({ scenario }: { scenario: SafetyScenario }) {
  return (
    <div key={scenario.id} className="flex flex-col gap-4">
      <div className="surface p-4 md:p-5">
        <h3 className="type-option text-ink">{scenario.input.label}</h3>
        <div className="mt-2 flex flex-col gap-1 type-body">
          {scenario.input.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </div>

      <ol
        aria-label="What each check did"
        className="divide-y divide-line surface"
      >
        {scenario.stages.map(({ stage, status, detail }, index) => (
          <li
            key={stage}
            style={{ animationDelay: `${index * 160}ms` }}
            className="flex animate-fade-in gap-3 p-4 md:p-5 reduce-motion:animate-none"
          >
            <StageNumber n={index + 1} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="type-option text-ink">
                  {STAGE_COPY[stage].title}
                </span>
                <StageStatusChip status={status} />
              </div>
              <p className="mt-1 type-body">{detail}</p>
            </div>
          </li>
        ))}
      </ol>

      <div
        style={{ animationDelay: `${scenario.stages.length * 160}ms` }}
        className="animate-fade-in surface p-4 md:p-5 reduce-motion:animate-none"
      >
        <h3 className="type-option text-ink">What the owner sees</h3>
        <div className="mt-3">
          <UrgencyBadge urgency={scenario.result.urgency} />
        </div>
        <div className="mt-3 flex flex-col gap-1 type-body">
          {scenario.result.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        {/* As on every real result card. */}
        <div className="mt-4">
          <ResultDisclaimer />
        </div>
      </div>
    </div>
  );
}

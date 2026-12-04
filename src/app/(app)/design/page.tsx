import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DesignPreview } from "@/components/design/design-preview";
import { healingTimeline } from "@/components/recovery/timeline-model";
import { Page } from "@/components/shell/page";
import { createMockData, MOCK_IDS } from "@/lib/mock";
import { manilaDate, manilaDateTime } from "@/lib/mock/dates";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { CheckIn, Medication } from "@/lib/types/recovery";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false },
};

const VIEWS = ["upcoming", "calendar", "history"];

type Answer = "better" | "same" | "worse" | "open";

/**
 * Sample plans for the healing timeline, built from the demo's own
 * check-in so every stop state shows: a short plan with each trend and a
 * skipped check-in, a two-week plan whose quiet stops shrink to dots, and
 * a plan with every check-in done.
 */
function sampleTimelines(template: CheckIn, now: Date) {
  const build = (
    startedDaysAgo: number,
    answers: readonly (readonly [day: number, answer: Answer])[],
  ) =>
    healingTimeline({
      plan: {
        startedOn: manilaDate(now, -startedDaysAgo),
        sourceCheckId: null,
      },
      checkIns: answers.map(([day, answer], index): CheckIn => {
        const dueAt = manilaDateTime(now, day - 1 - startedDaysAgo, "09:00");
        if (answer === "open" || !template.result?.ai) {
          return {
            ...template,
            id: `sample-${index}`,
            dueAt,
            completedAt: null,
            answers: null,
            media: [],
            result: null,
          };
        }
        return {
          ...template,
          id: `sample-${index}`,
          dueAt,
          completedAt: dueAt,
          media: [],
          result: {
            ...template.result,
            ai: { ...template.result.ai, trend: answer },
          },
        };
      }),
      petId: MOCK_IDS.pets.bantay,
      now,
    });

  return [
    {
      name: "A week, every state",
      note: "Done stops show the trend; a skipped one is dashed, never red. The next stop is ube and the pet stands at today.",
      timeline: build(4, [
        [2, "better"],
        [3, "open"],
        [4, "same"],
        [5, "open"],
        [7, "open"],
      ]),
    },
    {
      name: "Two weeks, daily",
      note: "On a long plan only the stops that matter now are full size: the start, the newest answer, the next one and the last.",
      timeline: build(
        5,
        Array.from({ length: 14 }, (_, index): [number, Answer] => [
          index + 2,
          index < 3 ? "better" : index === 3 ? "worse" : "open",
        ]),
      ),
    },
    {
      name: "Every check-in done",
      note: "Today holds at the end of the track, and Next up offers All better.",
      timeline: build(6, [
        [2, "same"],
        [4, "better"],
        [6, "better"],
      ]),
    },
  ];
}

/** Two sample medicines for the week grid, one with two dose times. */
function sampleMedicines(now: Date): Medication[] {
  return [
    {
      id: "sample-medicine-1",
      planId: MOCK_IDS.plans.bantayLimp,
      name: "Prescribed medicine",
      instructions: "As written on the vet's prescription label",
      doseTimes: ["08:00", "20:00"],
      startOn: manilaDate(now, -3),
      endOn: manilaDate(now, 4),
    },
    {
      id: "sample-medicine-2",
      planId: MOCK_IDS.plans.bantayLimp,
      name: "Second prescribed medicine",
      instructions: "As written on the vet's prescription label",
      doseTimes: ["12:00"],
      startOn: manilaDate(now, -1),
      endOn: null,
    },
  ];
}

export default async function DesignPage({
  searchParams,
}: PageProps<"/design">) {
  // Keep the internal design-system harness hidden in live production
  // deployments while still allowing local dev and no-backend CI e2e runs.
  if (
    process.env.NODE_ENV === "production" &&
    isSupabaseConfigured() &&
    process.env.ENABLE_DESIGN_PAGE !== "1"
  ) {
    notFound();
  }
  const now = new Date();
  const { pets, checkIns } = createMockData(now);
  const medicines = sampleMedicines(now);
  const dog = pets.find((pet) => pet.id === MOCK_IDS.pets.bantay);
  const cat = pets.find((pet) => pet.id === MOCK_IDS.pets.mingming);
  if (!dog || !cat) notFound();
  // The segmented control's sample keeps its view in the URL, as Records does.
  const requested = (await searchParams).view;
  const view =
    typeof requested === "string" && VIEWS.includes(requested)
      ? requested
      : "upcoming";

  return (
    <Page
      mood="petWorld"
      title="Design system"
      description="The living spec: every token, every component in every state, the four moods and the motion catalogue."
      wide
    >
      <DesignPreview
        dog={{ species: dog.species, ...dog.traits }}
        cat={{ species: cat.species, ...cat.traits }}
        view={view}
        timelines={sampleTimelines(checkIns[0], now)}
        doses={{
          medications: medicines,
          logs: [
            {
              medicationId: medicines[0].id,
              scheduledFor: manilaDateTime(now, -2, "08:00"),
            },
            {
              medicationId: medicines[0].id,
              scheduledFor: manilaDateTime(now, -2, "20:00"),
            },
            {
              medicationId: medicines[0].id,
              scheduledFor: manilaDateTime(now, -1, "08:00"),
            },
          ],
          nowIso: now.toISOString(),
        }}
      />
    </Page>
  );
}

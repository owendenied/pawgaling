import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { BreathCounter } from "@/components/records/breath-counter";
import { Page } from "@/components/shell/page";
import { choosePet } from "@/components/shell/pet-switcher";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { getMeasurementRules } from "@/lib/data/measurement-rules";
import { getRecentBreathCounts } from "@/lib/data/measurements";
import { getRedFlagRules } from "@/lib/data/red-flags";
import { formatDayAndTime } from "@/lib/format/dates";
import { ageInMonths } from "@/lib/measurements/breaths";

export const metadata: Metadata = { title: "Count breaths" };

const WHILE = {
  asleep: "asleep",
  resting: "resting",
  awake: "awake",
} as const;

/**
 * Counting a pet's breaths by tapping, for owners who want a number to
 * watch or to show the vet. The danger signs and the thresholds both come
 * from the database's rules, never from this page: the breathing
 * red-flag rule's own words, and the cited measurement rules.
 */
export default async function BreathsPage({
  searchParams,
}: PageProps<"/records/breaths">) {
  const now = new Date();
  const viewer = await requireViewer();
  const pet = choosePet(await getPets(), (await searchParams).pet);
  if (!pet) redirect("/onboarding");

  const [rules, redFlags, recent] = await Promise.all([
    getMeasurementRules(),
    getRedFlagRules(),
    getRecentBreathCounts(pet.id),
  ]);
  // A count never runs without its danger signs, as a check never runs
  // without its red-flag rules.
  const breathing = redFlags.find(
    (rule) =>
      rule.code === "breathing" &&
      (rule.species === null || rule.species === pet.species),
  );
  if (!breathing?.question) {
    throw new Error("The breathing red-flag rule has no question.");
  }

  return (
    <Page
      mood="results"
      title={`Count ${pet.name}'s breaths`}
      description="Half a minute, one tap for each breath in."
    >
      <BreathCounter
        petId={pet.id}
        name={pet.name}
        species={pet.species}
        ageMonths={ageInMonths(pet.birthDate, now)}
        rules={rules}
        dangerSigns={breathing.question}
        saving={viewer.kind === "owner"}
      />

      {recent.length > 0 && (
        <section aria-labelledby="recent-counts" className="mt-8">
          <h2 id="recent-counts" className="type-section text-ink">
            Recent counts
          </h2>
          <ul className="mt-3 divide-y divide-line surface">
            {recent.map((count) => (
              <li
                key={count.id}
                className="flex items-baseline justify-between gap-3 px-4 py-3"
              >
                <span className="type-body text-ink">
                  <span className="font-extrabold tabular-nums">
                    {count.perMinute}
                  </span>{" "}
                  a minute, {WHILE[count.context]}
                </span>
                <span className="type-caption text-muted">
                  {formatDayAndTime(count.measuredAt, now)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Page>
  );
}

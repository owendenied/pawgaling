import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { ResultDisclaimer } from "@/components/check/result-disclaimer";
import { UrgencyBadge } from "@/components/design/urgency-badge";
import { Page } from "@/components/shell/page";
import { SummaryActions } from "@/components/summary/summary-actions";
import { fixtures } from "@/lib/ai/fixtures";
import { vetSummaryOutputSchema } from "@/lib/ai/schemas/writing";
import {
  formatAge,
  formatDayAndTime,
  formatFullDate,
  manilaDay,
} from "@/lib/format/dates";
import { createMockData } from "@/lib/mock";
import { BODY_REGION_LABELS } from "@/lib/types/body-regions";

export const metadata: Metadata = { title: "Vet summary" };

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border-2 border-border bg-card p-5">
      <h2 className="mb-3 text-xl font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

const TRENDS = { better: "better", same: "about the same", worse: "worse" };
const words = (value: string) => value.replace("_", " ");

/** A summary of a symptom check or a recovery, written to hand to the vet. */
export default async function SummaryPage({
  params,
}: PageProps<"/summary/[id]">) {
  const now = new Date();
  // Sample data until summaries are generated and saved.
  const data = createMockData(now);
  const { id } = await params;
  const plan =
    data.plans.find((item) => item.id === id) ??
    data.plans.find((item) => item.sourceCheckId === id);
  const check = data.checks.find(
    (item) => item.id === id || item.id === plan?.sourceCheckId,
  );
  const pet = data.pets.find(
    (item) => item.id === (check?.petId ?? plan?.petId),
  );
  if (!pet) notFound();

  // Mock mode: the recorded summary text covers the recovery.
  const written = plan
    ? vetSummaryOutputSchema.parse(fixtures.writing.vetSummary)
    : null;
  const checkIns = data.checkIns
    .filter((item) => item.planId === plan?.id && item.completedAt)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const medications = data.medications.filter(
    (item) => item.planId === plan?.id,
  );
  const doses = data.doseLogs.filter((log) =>
    medications.some((medication) => medication.id === log.medicationId),
  );
  const ai = check?.result?.ai;

  return (
    <Page
      mood="results"
      title={`Vet summary: ${pet.name}`}
      description={`Prepared ${formatFullDate(manilaDay(now))} with Pawgaling`}
    >
      <SummaryActions />
      <div className="mt-6 flex flex-col gap-6">
        <Section title="The pet">
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
            <dt className="font-extrabold">Species</dt>
            <dd className="capitalize">{pet.species}</dd>
            <dt className="font-extrabold">Breed</dt>
            <dd>
              {pet.breed}
              {pet.isMixedBreed && " (mixed breed)"}
            </dd>
            <dt className="font-extrabold">Age</dt>
            <dd>{formatAge(pet.birthDate, now)}</dd>
            <dt className="font-extrabold">Sex</dt>
            <dd className="capitalize">{pet.sex}</dd>
            {pet.weightKg && (
              <>
                <dt className="font-extrabold">Weight</dt>
                <dd>{pet.weightKg} kg</dd>
              </>
            )}
          </dl>
        </Section>

        {written && (
          <Section title="Summary">
            <p>{written.overview}</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Written by AI from the owner&apos;s records.
            </p>
          </Section>
        )}

        {check?.result && (
          <Section title="Symptom check">
            <p className="mb-2 text-muted-foreground">
              {formatDayAndTime(check.createdAt, now)}
            </p>
            <UrgencyBadge urgency={check.result.urgency} />
            <ul className="mt-3 flex list-disc flex-col gap-1 pl-5">
              <li>
                The owner said: “
                {ai?.voiceNote?.englishSummary ?? check.description}”
              </li>
              {check.bodyRegion && (
                <li>Where: {BODY_REGION_LABELS[check.bodyRegion]}</li>
              )}
              {check.result.redFlagMatches.map((match) => (
                <li key={match.ruleId}>Red flag: {match.message}</li>
              ))}
              {ai?.moments.map((moment) => (
                <li key={moment.time}>
                  At {moment.time} in the video: {moment.observation}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {plan && (
          <Section title="Recovery">
            <p className="font-extrabold">{plan.title}</p>
            <p className="text-muted-foreground">
              Started {formatFullDate(plan.startedOn)}
            </p>
            <ul className="mt-3 flex list-disc flex-col gap-1 pl-5">
              {checkIns.map((checkIn) => (
                <li key={checkIn.id}>
                  {formatFullDate(
                    manilaDay(checkIn.completedAt ?? checkIn.dueAt),
                  )}
                  : check-in,{" "}
                  {checkIn.result?.ai
                    ? TRENDS[checkIn.result.ai.trend]
                    : "done"}
                  {checkIn.answers &&
                    ` (eating ${words(checkIn.answers.eating)}, energy ${words(checkIn.answers.energy)})`}
                </li>
              ))}
              {medications.map((medication) => (
                <li key={medication.id}>
                  {medication.name} ({medication.instructions}): {doses.length}{" "}
                  {doses.length === 1 ? "dose" : "doses"} given
                </li>
              ))}
            </ul>
          </Section>
        )}

        {written && (
          <Section title="Questions for the vet">
            <ul className="flex list-disc flex-col gap-1 pl-5">
              {written.questionsForVet.map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ul>
          </Section>
        )}

        <footer className="border-t-2 pt-4">
          <ResultDisclaimer />
        </footer>
      </div>
    </Page>
  );
}

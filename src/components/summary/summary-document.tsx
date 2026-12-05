import type { ReactNode } from "react";

import { ResultDisclaimer } from "@/components/check/result-disclaimer";
import { UrgencyBadge } from "@/components/design/urgency-badge";
import {
  formatAge,
  formatFullDate,
  formatFullDateAndTime,
  manilaDay,
} from "@/lib/format/dates";
import { BODY_REGION_LABELS } from "@/lib/types/body-regions";
import type { RecordKind } from "@/lib/types/records";
import type { SummaryRecovery, VetSummary } from "@/lib/types/summary";

import { RegionDiagram } from "./region-diagram";
import {
  checkInWords,
  RECOVERY_STATUS,
  SEX_WORDS,
  medicationLine,
  writtenBy,
} from "./summary-words";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="surface p-5 md:p-6 print:break-inside-avoid print:border-2 print:border-ink/30 print:shadow-none">
      <h2 className="mb-3 text-xl font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-muted">{children}</p>;
}

const RECORD_HEADINGS: Record<RecordKind, string> = {
  vaccine: "Vaccines",
  deworming: "Deworming",
  vet_visit: "Vet visits",
};

function Recovery({ plan }: { plan: SummaryRecovery }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-lg font-extrabold">{plan.title}</h3>
        <UrgencyBadge urgency={plan.urgency} />
      </div>
      <p className="text-muted">
        {RECOVERY_STATUS[plan.status]} · started{" "}
        {formatFullDate(plan.startedOn)}
        {plan.endedOn && `, ended ${formatFullDate(plan.endedOn)}`}
      </p>
      {plan.checkIns.length > 0 && (
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {plan.checkIns.map((checkIn, index) => (
            <li key={`${checkIn.at}-${index}`}>
              {formatFullDateAndTime(checkIn.at)}: {checkInWords(checkIn)}
            </li>
          ))}
        </ul>
      )}
      {plan.medications.length > 0 && (
        <>
          <p className="mt-1 font-extrabold">
            Medicine, as prescribed by the vet and entered by the owner
          </p>
          <ul className="flex list-disc flex-col gap-1 pl-5">
            {plan.medications.map((medication, index) => (
              <li key={`${medication.name}-${medication.startOn}-${index}`}>
                {medicationLine(medication)}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/**
 * A vet summary's content: the pet, recent symptom checks with their
 * urgency and video moments, recoveries with check-ins and doses, and
 * health records, ending with the AI disclaimer. The owner's page and the
 * shared page both show it; `written` replaces the written part, e.g.
 * with the owner's editor.
 */
export function SummaryDocument({
  summary,
  written,
}: {
  summary: VetSummary;
  written?: ReactNode;
}) {
  const at = new Date(summary.preparedAt);
  const { pet } = summary;

  return (
    <div className="flex flex-col gap-6">
      <Section title="The pet">
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
          <dt className="font-extrabold">Name</dt>
          <dd>{pet.name}</dd>
          <dt className="font-extrabold">Species</dt>
          <dd className="capitalize">{pet.species}</dd>
          <dt className="font-extrabold">Breed</dt>
          <dd>
            {pet.breed}
            {pet.isMixedBreed &&
              pet.breed !== "Mixed breed" &&
              " (mixed breed)"}
          </dd>
          <dt className="font-extrabold">Age</dt>
          <dd>
            {formatAge(pet.birthDate, at)} (born {formatFullDate(pet.birthDate)}
            , may be an estimate)
          </dd>
          <dt className="font-extrabold">Sex</dt>
          <dd>{SEX_WORDS[pet.sex]}</dd>
          {pet.weightKg !== null && (
            <>
              <dt className="font-extrabold">Weight</dt>
              <dd>{pet.weightKg} kg</dd>
            </>
          )}
        </dl>
      </Section>

      {written ??
        (summary.written && (
          <Section title="Summary">
            <p>{summary.written.overview}</p>
            {summary.written.timeline.length > 0 && (
              <>
                <h3 className="mt-4 font-extrabold">Timeline</h3>
                <ol className="mt-1 flex flex-col gap-1">
                  {summary.written.timeline.map((line, index) => (
                    <li key={`${line.date}-${line.event}-${index}`}>
                      <span className="font-extrabold">
                        {formatFullDate(line.date)}:
                      </span>{" "}
                      {line.event}
                    </li>
                  ))}
                </ol>
              </>
            )}
            <p className="mt-3 text-sm text-muted">
              {writtenBy(summary.written)}
            </p>
          </Section>
        ))}

      <Section title="Symptom checks">
        {summary.checks.length === 0 ? (
          <Empty>No symptom checks in the last 90 days.</Empty>
        ) : (
          <ol className="flex flex-col gap-5">
            {summary.checks.map((check, index) => (
              <li key={`${check.at}-${index}`} className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-lg font-extrabold">
                    {formatFullDateAndTime(check.at)}
                  </h3>
                  <UrgencyBadge urgency={check.urgency} />
                </div>
                <ul className="flex list-disc flex-col gap-1 pl-5">
                  {check.ownerWords && (
                    <li>The owner said: “{check.ownerWords}”</li>
                  )}
                  {check.bodyRegion && (
                    <li>Where: {BODY_REGION_LABELS[check.bodyRegion]}</li>
                  )}
                  {check.personBitten && <li>The pet bit a person.</li>}
                  {check.redFlags.map((message) => (
                    <li key={message}>Urgent sign: {message}</li>
                  ))}
                  {check.summary && (
                    <li>What the check saw: {check.summary}</li>
                  )}
                  {check.moments.map((moment, index) => (
                    <li key={`${moment.time}-${index}`}>
                      At {moment.time} in the video: {moment.observation}
                    </li>
                  ))}
                  {check.watchFor.length > 0 && (
                    <li>Watch for: {check.watchFor.join("; ")}</li>
                  )}
                </ul>
                {check.bodyRegion && (
                  <RegionDiagram region={check.bodyRegion} className="ml-5" />
                )}
              </li>
            ))}
          </ol>
        )}
      </Section>

      <Section title="Recovery">
        {summary.recovery.length === 0 ? (
          <Empty>No recovery plan in the last 90 days.</Empty>
        ) : (
          <div className="flex flex-col gap-5">
            {summary.recovery.map((plan, index) => (
              <Recovery
                key={`${plan.title}-${plan.startedOn}-${index}`}
                plan={plan}
              />
            ))}
          </div>
        )}
      </Section>

      <Section title="Health records">
        {summary.records.length === 0 ? (
          <Empty>No vaccines, deworming or vet visits recorded.</Empty>
        ) : (
          <div className="flex flex-col gap-4">
            {(Object.keys(RECORD_HEADINGS) as RecordKind[]).map((kind) => {
              const list = summary.records.filter((r) => r.kind === kind);
              if (list.length === 0) return null;
              return (
                <div key={kind}>
                  <h3 className="font-extrabold">{RECORD_HEADINGS[kind]}</h3>
                  <ul className="mt-1 flex list-disc flex-col gap-1 pl-5">
                    {list.map((record, index) => (
                      <li key={`${record.name}-${record.givenOn}-${index}`}>
                        {record.name}: {formatFullDate(record.givenOn)}
                        {record.nextDueOn &&
                          `, next due ${formatFullDate(record.nextDueOn)}`}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </Section>

      {!written &&
        summary.written &&
        summary.written.questionsForVet.length > 0 && (
          <Section title="Questions for the vet">
            <ul className="flex list-disc flex-col gap-1 pl-5">
              {summary.written.questionsForVet.map((question, index) => (
                <li key={`${question}-${index}`}>{question}</li>
              ))}
            </ul>
          </Section>
        )}

      {/* Added from "Ask about {name}": the owner's words, as typed. */}
      {summary.ownerQuestions.length > 0 && (
        <Section title="The owner's questions">
          <ul className="flex list-disc flex-col gap-1 pl-5">
            {summary.ownerQuestions.map((question, index) => (
              <li key={`${question}-${index}`}>{question}</li>
            ))}
          </ul>
        </Section>
      )}

      <footer className="flex flex-col gap-3 border-t-2 pt-4">
        <p className="text-sm text-muted">
          Prepared {formatFullDate(manilaDay(at))} from the owner&apos;s records
          in Pawgaling. Pawgaling is a companion to veterinary care: it
          doesn&apos;t diagnose or prescribe.
        </p>
        <ResultDisclaimer />
      </footer>
    </div>
  );
}

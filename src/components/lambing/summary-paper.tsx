import type { ReactNode } from "react";

import { UrgencyLine } from "@/components/design/urgency-note";
import { RegionDiagram } from "@/components/summary/region-diagram";
import {
  checkInWords,
  medicationLine,
  RECOVERY_STATUS,
  SEX_WORDS,
} from "@/components/summary/summary-words";
import {
  formatAge,
  formatFullDate,
  formatFullDateAndTime,
  manilaDay,
} from "@/lib/format/dates";
import { DISCLAIMER_EN, DISCLAIMER_FIL } from "@/lib/safety/disclaimers";
import { BODY_REGION_LABELS } from "@/lib/types/body-regions";
import type { RecordKind } from "@/lib/types/records";
import type { VetSummary } from "@/lib/types/summary";

import { DocHeading, DocList, WrittenSummary } from "./written-parts";

const DL =
  "grid grid-cols-[110px_1fr] gap-x-4 gap-y-2 text-[15px] leading-[1.45] lg:grid-cols-[160px_1fr] [&_dd]:font-bold [&_dd]:text-ink [&_dt]:font-extrabold [&_dt]:text-paper-muted";

// One entry under a hairline: a check, a plan.
const ENTRY = "border-t-[1.5px] border-paper-line py-3.5 last:pb-0";
const ENTRY_LINE = "mt-1 text-[14.5px] leading-normal text-ink-soft";

const RECORD_ORDER: readonly RecordKind[] = [
  "vaccine",
  "deworming",
  "vet_visit",
];

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-[15px] text-paper-muted">{children}</p>;
}

/**
 * The vet summary as a document, in the new look: the pet's face and
 * name over a ruled line, then the pet, the written summary and its
 * timeline, symptom checks, recovery, medicine as prescribed, records
 * and questions, ending with who prepared it and the AI disclaimer in
 * both languages. Every value comes from the summary as saved; medicine
 * is only ever what the owner typed from the vet's prescription.
 *
 * `top` and `questions` replace the written part's two places, e.g. with
 * the owner's editable version.
 */
export function SummaryPaper({
  summary,
  face,
  top,
  questions,
}: {
  summary: VetSummary;
  /** The pet's round face beside the title. */
  face?: ReactNode;
  top?: ReactNode;
  questions?: ReactNode;
}) {
  const at = new Date(summary.preparedAt);
  const year = Number(manilaDay(at).slice(0, 4));
  const { pet, written } = summary;
  const medications = summary.recovery.flatMap((plan) => plan.medications);
  const records = [...summary.records].sort(
    (a, b) => RECORD_ORDER.indexOf(a.kind) - RECORD_ORDER.indexOf(b.kind),
  );

  return (
    <article className="mx-3 rounded-[28px] bg-snow px-[22px] py-7 text-ink shadow-[0_30px_60px_-36px_rgb(43_40_64/0.4)] lg:mx-0 lg:rounded-[32px] lg:px-16 lg:py-[52px] print:m-0 print:p-0 print:shadow-none">
      <header className="flex items-center gap-4 border-b-2 border-ink pb-5">
        {face}
        <div className="min-w-0">
          <h1 className="font-heading text-[30px] leading-[1.05] font-semibold lg:text-[38px]">
            Vet summary: {pet.name}
          </h1>
          <p className="mt-1 text-[13.5px] font-bold text-paper-muted">
            Prepared {formatFullDate(manilaDay(at))} with Pawgaling
          </p>
        </div>
      </header>

      <DocHeading>The pet</DocHeading>
      <dl className={DL}>
        <dt>Species</dt>
        <dd className="capitalize">{pet.species}</dd>
        <dt>Breed</dt>
        <dd>
          {pet.breed}
          {pet.isMixedBreed && pet.breed !== "Mixed breed" && " (mixed breed)"}
        </dd>
        <dt>Age</dt>
        <dd>
          {formatAge(pet.birthDate, at)} (born {formatFullDate(pet.birthDate)},
          may be an estimate)
        </dd>
        <dt>Sex</dt>
        <dd>{SEX_WORDS[pet.sex]}</dd>
        {pet.weightKg !== null && (
          <>
            <dt>Weight</dt>
            <dd>{pet.weightKg} kg</dd>
          </>
        )}
      </dl>

      {top ??
        (written && <WrittenSummary written={written} preparedYear={year} />)}

      <DocHeading>Symptom checks</DocHeading>
      {summary.checks.length === 0 ? (
        <Empty>No symptom checks in the last 90 days.</Empty>
      ) : (
        <ol>
          {summary.checks.map((check) => {
            const said = [
              check.ownerWords && `The owner said: “${check.ownerWords}”`,
              check.bodyRegion &&
                `Where: ${BODY_REGION_LABELS[check.bodyRegion].toLowerCase()}.`,
              check.personBitten && "The pet bit a person.",
            ].filter(Boolean);
            return (
              <li key={check.at} className={ENTRY}>
                <h3 className="text-[16px] font-extrabold">
                  {formatFullDateAndTime(check.at)}
                </h3>
                <UrgencyLine urgency={check.urgency} className="my-1.5" />
                {said.length > 0 && (
                  <p className={ENTRY_LINE}>{said.join(" ")}</p>
                )}
                {check.redFlags.map((message) => (
                  <p key={message} className={ENTRY_LINE}>
                    Urgent sign: {message}
                  </p>
                ))}
                {check.summary && (
                  <p className={ENTRY_LINE}>
                    What the check saw: {check.summary}
                  </p>
                )}
                {check.moments.map((moment) => (
                  <p key={moment.time} className={ENTRY_LINE}>
                    At {moment.time} in the video: {moment.observation}
                  </p>
                ))}
                {check.watchFor.length > 0 && (
                  <p className={ENTRY_LINE}>
                    Watch for: {check.watchFor.join("; ")}
                  </p>
                )}
                {check.bodyRegion && (
                  <RegionDiagram region={check.bodyRegion} className="mt-2" />
                )}
              </li>
            );
          })}
        </ol>
      )}

      <DocHeading>Recovery</DocHeading>
      {summary.recovery.length === 0 ? (
        <Empty>No recovery plan in the last 90 days.</Empty>
      ) : (
        <ol>
          {summary.recovery.map((plan) => (
            <li key={`${plan.title}-${plan.startedOn}`} className={ENTRY}>
              <h3 className="text-[16px] font-extrabold">{plan.title}</h3>
              <UrgencyLine urgency={plan.urgency} className="my-1.5" />
              <p className={ENTRY_LINE}>
                {RECOVERY_STATUS[plan.status]}, started{" "}
                {formatFullDate(plan.startedOn)}
                {plan.endedOn && `, ended ${formatFullDate(plan.endedOn)}`}
              </p>
              {plan.checkIns.map((checkIn) => (
                <p key={checkIn.at} className={ENTRY_LINE}>
                  Check-in {formatFullDateAndTime(checkIn.at)}:{" "}
                  {checkInWords(checkIn)}
                </p>
              ))}
            </li>
          ))}
        </ol>
      )}

      {medications.length > 0 && (
        <>
          <DocHeading>
            Medicine, as prescribed by the vet and entered by the owner
          </DocHeading>
          <div className="flex flex-col gap-2">
            {medications.map((medication) => (
              <p
                key={`${medication.name}-${medication.startOn}`}
                className="text-[16px] leading-[1.55]"
              >
                {medicationLine(medication)}
              </p>
            ))}
          </div>
        </>
      )}

      <DocHeading>Health records</DocHeading>
      {records.length === 0 ? (
        <Empty>No vaccines, deworming or vet visits recorded.</Empty>
      ) : (
        <dl className={DL}>
          {records.map((record) => (
            <div key={`${record.name}-${record.givenOn}`} className="contents">
              <dt>{record.name}</dt>
              <dd>
                {formatFullDate(record.givenOn)}
                {record.nextDueOn &&
                  ` · next ${formatFullDate(record.nextDueOn)}`}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {questions ??
        (written && written.questionsForVet.length > 0 && (
          <>
            <DocHeading>Questions for the vet</DocHeading>
            <DocList items={written.questionsForVet} />
          </>
        ))}

      {/* Added from "Ask about {name}": the owner's words, as typed. */}
      {summary.ownerQuestions.length > 0 && (
        <>
          <DocHeading>The owner&apos;s questions</DocHeading>
          <DocList items={summary.ownerQuestions} />
        </>
      )}

      <footer className="mt-7 flex flex-col gap-1.5 rounded-[18px] bg-paper px-4 py-3.5 text-[13.5px] leading-normal font-bold text-paper-muted">
        <p>
          Prepared from the owner&apos;s records in Pawgaling. Pawgaling is a
          companion to veterinary care: it doesn&apos;t diagnose or prescribe.
        </p>
        <p>{DISCLAIMER_EN}</p>
        <p lang="fil">{DISCLAIMER_FIL}</p>
      </footer>
    </article>
  );
}

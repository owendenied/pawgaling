import "server-only";

import {
  Document,
  Page,
  Path,
  renderToBuffer,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import type { ReactNode } from "react";

import {
  checkInWords,
  medicationLine,
  writtenBy,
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
import { DIAGRAM_PARTS, DIAGRAM_VIEWBOX } from "@/lib/summary/region-diagram";
import { BODY_REGION_LABELS, type BodyRegion } from "@/lib/types/body-regions";
import type { RecordKind } from "@/lib/types/records";
import type { VetSummary } from "@/lib/types/summary";
import { URGENCY_LABELS, type Urgency } from "@/lib/types/urgency";

/*
 * The vet summary as a PDF, with the same parts and words as the page.
 * PDFs can't read our CSS, so the brand tokens are written out (ink,
 * muted, ube-ink, ube-tint, line and the urgency colors), and urgency always comes with
 * its label. It uses Helvetica, which PDF readers have built in.
 */

const INK = "#2B2840";
const MUTED = "#615C76";
const UBE_INK = "#4C2BB0";
const LINE = "#E5E1EE";
const UBE_TINT = "#EFE9FF";
const SNOW = "#FFFFFF";
const URGENCY_COLORS: Record<Urgency, string> = {
  go_now: "#E5484D",
  see_vet_soon: "#FF8A3D",
  monitor: "#FFC21A",
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 40,
    paddingBottom: 90,
    paddingHorizontal: 44,
    fontFamily: "Helvetica",
    fontSize: 10.5,
    lineHeight: 1.45,
    color: INK,
  },
  title: { fontFamily: "Helvetica-Bold", fontSize: 20 },
  subtitle: { color: MUTED, marginTop: 2, marginBottom: 14 },
  section: {
    borderTopWidth: 1.5,
    borderTopColor: LINE,
    paddingTop: 10,
    marginTop: 12,
  },
  heading: {
    fontFamily: "Helvetica-Bold",
    fontSize: 13,
    color: UBE_INK,
    marginBottom: 6,
  },
  subheading: { fontFamily: "Helvetica-Bold", fontSize: 11 },
  row: { flexDirection: "row", marginBottom: 2 },
  label: { fontFamily: "Helvetica-Bold", width: 70 },
  bullet: { flexDirection: "row", marginBottom: 2, paddingLeft: 4 },
  dot: { width: 10 },
  muted: { color: MUTED },
  urgency: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 3,
  },
  swatch: { width: 8, height: 8, borderRadius: 4, marginRight: 5 },
  block: { marginBottom: 9 },
  // Placed from the top (A4 is 841.89 points tall): react-pdf 4 drops a
  // page-number (`render`) element anchored with `bottom`, which left the
  // PDF with no disclaimer at all.
  footer: {
    position: "absolute",
    top: 841.89 - 72,
    left: 44,
    right: 44,
    fontSize: 8,
    color: MUTED,
    borderTopWidth: 1,
    borderTopColor: LINE,
    paddingTop: 6,
  },
});

const RECORD_HEADINGS: Record<RecordKind, string> = {
  vaccine: "Vaccines",
  deworming: "Deworming",
  vet_visit: "Vet visits",
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.heading}>{title}</Text>
      {children}
    </View>
  );
}

/** The region diagram from the page, drawn with the PDF's own shapes. */
function RegionDiagram({ region }: { region: BodyRegion }) {
  const { width, height } = DIAGRAM_VIEWBOX;
  return (
    <Svg
      viewBox={`0 0 ${width} ${height}`}
      style={{
        width: 120,
        height: (120 * height) / width,
        marginLeft: 12,
        marginTop: 4,
      }}
    >
      {DIAGRAM_PARTS.map((part, index) => {
        const picked = part.region === region;
        return (
          <Path
            key={index}
            d={part.d}
            fill={picked ? UBE_TINT : part.far ? LINE : SNOW}
            stroke={picked ? UBE_INK : INK}
            strokeWidth={picked ? 2.5 : 1.5}
            strokeLinejoin="round"
          />
        );
      })}
    </Svg>
  );
}

function Bullet({ children }: { children: ReactNode }) {
  return (
    <View style={styles.bullet} wrap={false}>
      <Text style={styles.dot}>•</Text>
      <Text style={{ flex: 1 }}>{children}</Text>
    </View>
  );
}

function UrgencyLine({ urgency }: { urgency: Urgency }) {
  return (
    <View style={styles.urgency}>
      <View
        style={[styles.swatch, { backgroundColor: URGENCY_COLORS[urgency] }]}
      />
      <Text style={styles.subheading}>{URGENCY_LABELS[urgency]}</Text>
    </View>
  );
}

/** The summary laid out as PDF pages. */
export function SummaryPdf({ summary }: { summary: VetSummary }) {
  const at = new Date(summary.preparedAt);
  const { pet, written } = summary;
  const prepared = `Prepared ${formatFullDate(manilaDay(at))} from the owner's records in Pawgaling`;

  return (
    <Document
      title={`Vet summary: ${pet.name}`}
      author="Pawgaling"
      language="en"
    >
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Vet summary: {pet.name}</Text>
        <Text style={styles.subtitle}>{prepared}</Text>

        <Section title="The pet">
          {[
            ["Species", pet.species === "dog" ? "Dog" : "Cat"],
            [
              "Breed",
              `${pet.breed}${pet.isMixedBreed && pet.breed !== "Mixed breed" ? " (mixed breed)" : ""}`,
            ],
            [
              "Age",
              `${formatAge(pet.birthDate, at)} (born ${formatFullDate(pet.birthDate)}, may be an estimate)`,
            ],
            ["Sex", SEX_WORDS[pet.sex]],
            ...(pet.weightKg !== null
              ? [["Weight", `${pet.weightKg} kg`]]
              : []),
          ].map(([label, value]) => (
            <View key={label} style={styles.row}>
              <Text style={styles.label}>{label}</Text>
              <Text style={{ flex: 1 }}>{value}</Text>
            </View>
          ))}
        </Section>

        {written && (
          <Section title="Summary">
            <Text>{written.overview}</Text>
            {written.timeline.length > 0 && (
              <Text style={[styles.subheading, { marginTop: 6 }]}>
                Timeline
              </Text>
            )}
            {written.timeline.map((line) => (
              <Bullet key={`${line.date}-${line.event}`}>
                {formatFullDate(line.date)}: {line.event}
              </Bullet>
            ))}
            <Text style={[styles.muted, { marginTop: 4 }]}>
              {writtenBy(written)}
            </Text>
          </Section>
        )}

        <Section title="Symptom checks">
          {summary.checks.length === 0 ? (
            <Text style={styles.muted}>
              No symptom checks in the last 90 days.
            </Text>
          ) : (
            summary.checks.map((check) => (
              <View key={check.at} style={styles.block} wrap={false}>
                <Text style={styles.subheading}>
                  {formatFullDateAndTime(check.at)}
                </Text>
                <UrgencyLine urgency={check.urgency} />
                {check.ownerWords && (
                  <Bullet>The owner said: “{check.ownerWords}”</Bullet>
                )}
                {check.bodyRegion && (
                  <Bullet>Where: {BODY_REGION_LABELS[check.bodyRegion]}</Bullet>
                )}
                {check.bodyRegion && (
                  <RegionDiagram region={check.bodyRegion} />
                )}
                {check.personBitten && <Bullet>The pet bit a person.</Bullet>}
                {check.redFlags.map((message) => (
                  <Bullet key={message}>Urgent sign: {message}</Bullet>
                ))}
                {check.summary && (
                  <Bullet>What the check saw: {check.summary}</Bullet>
                )}
                {check.moments.map((moment) => (
                  <Bullet key={moment.time}>
                    At {moment.time} in the video: {moment.observation}
                  </Bullet>
                ))}
                {check.watchFor.length > 0 && (
                  <Bullet>Watch for: {check.watchFor.join("; ")}</Bullet>
                )}
              </View>
            ))
          )}
        </Section>

        <Section title="Recovery">
          {summary.recovery.length === 0 ? (
            <Text style={styles.muted}>
              No recovery plan in the last 90 days.
            </Text>
          ) : (
            summary.recovery.map((plan) => (
              <View
                key={`${plan.title}-${plan.startedOn}`}
                style={styles.block}
              >
                <Text style={styles.subheading}>{plan.title}</Text>
                <UrgencyLine urgency={plan.urgency} />
                <Text style={styles.muted}>
                  {RECOVERY_STATUS[plan.status]} · started{" "}
                  {formatFullDate(plan.startedOn)}
                  {plan.endedOn
                    ? `, ended ${formatFullDate(plan.endedOn)}`
                    : ""}
                </Text>
                {plan.checkIns.map((checkIn) => (
                  <Bullet key={checkIn.at}>
                    {formatFullDateAndTime(checkIn.at)}: {checkInWords(checkIn)}
                  </Bullet>
                ))}
                {plan.medications.length > 0 && (
                  <Text style={[styles.subheading, { marginTop: 4 }]}>
                    Medicine, as prescribed by the vet and entered by the owner
                  </Text>
                )}
                {plan.medications.map((medication) => (
                  <Bullet key={`${medication.name}-${medication.startOn}`}>
                    {medicationLine(medication)}
                  </Bullet>
                ))}
              </View>
            ))
          )}
        </Section>

        <Section title="Health records">
          {summary.records.length === 0 ? (
            <Text style={styles.muted}>
              No vaccines, deworming or vet visits recorded.
            </Text>
          ) : (
            (Object.keys(RECORD_HEADINGS) as RecordKind[]).map((kind) => {
              const list = summary.records.filter((r) => r.kind === kind);
              if (list.length === 0) return null;
              return (
                <View key={kind} style={styles.block}>
                  <Text style={styles.subheading}>{RECORD_HEADINGS[kind]}</Text>
                  {list.map((record) => (
                    <Bullet key={`${record.name}-${record.givenOn}`}>
                      {record.name}: {formatFullDate(record.givenOn)}
                      {record.nextDueOn
                        ? `, next due ${formatFullDate(record.nextDueOn)}`
                        : ""}
                    </Bullet>
                  ))}
                </View>
              );
            })
          )}
        </Section>

        {written && written.questionsForVet.length > 0 && (
          <Section title="Questions for the vet">
            {written.questionsForVet.map((question) => (
              <Bullet key={question}>{question}</Bullet>
            ))}
          </Section>
        )}

        {summary.ownerQuestions.length > 0 && (
          <Section title="The owner's questions">
            {summary.ownerQuestions.map((question) => (
              <Bullet key={question}>{question}</Bullet>
            ))}
          </Section>
        )}

        <View style={styles.footer} fixed>
          <Text>{DISCLAIMER_EN}</Text>
          <Text>{DISCLAIMER_FIL}</Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Vet summary: ${pet.name} · page ${pageNumber} of ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}

/**
 * Makes the summary's PDF.
 *
 * @param summary - The summary, as the page shows it.
 * @returns The PDF's bytes.
 */
export async function renderSummaryPdf(summary: VetSummary): Promise<Buffer> {
  return renderToBuffer(<SummaryPdf summary={summary} />);
}

/**
 * The file name for a summary's PDF, e.g. "Bantay-vet-summary-2026-10-30.pdf".
 * Letters outside plain ASCII and spaces become hyphens, so every browser
 * saves it as written.
 *
 * @param summary - The summary.
 * @returns The file name.
 */
export function summaryPdfName(summary: VetSummary): string {
  const name =
    summary.pet.name.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") ||
    "pet";
  return `${name}-vet-summary-${manilaDay(summary.preparedAt)}.pdf`;
}

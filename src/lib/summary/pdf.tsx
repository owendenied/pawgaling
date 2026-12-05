import "server-only";

import {
  Circle,
  Document,
  Ellipse,
  Font,
  G,
  Page,
  Path,
  Polyline,
  Rect,
  renderToBuffer,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import type { ComponentProps, ReactNode } from "react";

import {
  checkInWords,
  EATING_WORDS,
  ENERGY_WORDS,
  latestCheckIn,
  medicationLine,
  nextDueRecord,
  RECORD_KIND_WORDS,
  RECOVERY_STATUS,
  SEX_WORDS,
  TREND_WORDS,
  writtenBy,
} from "@/components/summary/summary-words";
import { ICON_GLYPH_TRANSFORM, PAW_MARK } from "@/lib/design/paw-mark";
import {
  daysFrom,
  formatAge,
  formatDueIn,
  formatFullDate,
  formatFullDateAndTime,
  manilaDay,
} from "@/lib/format/dates";
import { DISCLAIMER_EN, DISCLAIMER_FIL } from "@/lib/safety/disclaimers";
import { DIAGRAM_PARTS, DIAGRAM_VIEWBOX } from "@/lib/summary/region-diagram";
import { BODY_REGION_LABELS, type BodyRegion } from "@/lib/types/body-regions";
import type { RecordKind } from "@/lib/types/records";
import type {
  SummaryCheck,
  SummaryRecovery,
  VetSummary,
} from "@/lib/types/summary";
import { URGENCY_LABELS, type Urgency } from "@/lib/types/urgency";

/*
 * The vet summary as a PDF, with the same parts and words as the page,
 * laid out like a clinic document: a letterhead, the patient's details,
 * an "at a glance" row, then checks, recoveries and records as cards and
 * tables a vet can scan. PDFs can't read our CSS, so the brand tokens are
 * written out below (a unit test keeps them equal to globals.css), and
 * urgency always comes as icon, label and colour together. It uses
 * Helvetica, which every PDF reader has built in.
 */

/** The design tokens the PDF uses, named as in globals.css. */
export const PDF_COLORS = {
  ink: "#2b2840",
  "ink-soft": "#4a4560",
  muted: "#615c76",
  line: "#e5e1ee",
  cloud: "#f7f5fb",
  snow: "#ffffff",
  ube: "#7a4ff0",
  "ube-ink": "#4c2bb0",
  "ube-tint": "#efe9ff",
  mango: "#ffc21a",
  papaya: "#ff8a3d",
  "papaya-tint": "#ffe9d9",
  "papaya-ink": "#9a4208",
  "calamansi-tint": "#e3f8d4",
  "calamansi-ink": "#2c6b0c",
  gumamela: "#e5484d",
} as const;

const C = PDF_COLORS;
/** globals.css mixes it: 12% gumamela on white. */
const GUMAMELA_TINT = "#fce9ea";

const FONT = "Helvetica";
const BOLD = "Helvetica-Bold";
const ITALIC = "Helvetica-Oblique";

type Style = ComponentProps<typeof View>["style"];

// Words wrap whole: react-pdf would otherwise split them with hyphens
// ("es-timate"), which reads badly in names and medicine.
Font.registerHyphenationCallback((word) => [word]);

/** A4 in points, and where the footer starts on every page. */
const PAGE_HEIGHT = 841.89;
const FOOTER_TOP = PAGE_HEIGHT - 72;

// react-pdf turns a parent's line height into points, so any text bigger
// than the body sets its own; without it the title ran into the line under it.
const styles = StyleSheet.create({
  page: {
    paddingTop: 40,
    // Content stops 14 points above the footer.
    paddingBottom: PAGE_HEIGHT - FOOTER_TOP + 14,
    paddingHorizontal: 42,
    fontFamily: FONT,
    fontSize: 9.5,
    lineHeight: 1.45,
    color: C["ink-soft"],
  },

  runningHead: {
    position: "absolute",
    top: 20,
    left: 42,
    right: 42,
    fontSize: 8,
    color: C.muted,
  },

  letterhead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brand: { flexDirection: "row", alignItems: "center" },
  docTitle: {
    fontFamily: BOLD,
    fontSize: 15,
    lineHeight: 1.2,
    color: C.ink,
  },
  prepared: { alignItems: "flex-end" },
  rule: { height: 2, backgroundColor: C.ube, marginTop: 12 },

  petName: {
    fontFamily: BOLD,
    fontSize: 26,
    lineHeight: 1.15,
    color: C.ink,
    marginTop: 16,
  },
  signalment: {
    flexDirection: "row",
    marginTop: 8,
    backgroundColor: C.cloud,
    borderRadius: 8,
    paddingVertical: 9,
  },
  fact: { paddingHorizontal: 11 },
  factDivider: { borderLeftWidth: 1, borderLeftColor: C.line },
  factValue: {
    fontFamily: BOLD,
    fontSize: 10.5,
    lineHeight: 1.3,
    color: C.ink,
  },

  label: {
    fontFamily: BOLD,
    fontSize: 7.5,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    color: C.muted,
    marginBottom: 2,
  },
  small: { fontSize: 8.5, color: C.muted },
  strong: { fontFamily: BOLD, color: C.ink },
  plain: { color: C.ink },

  glance: { flexDirection: "row", marginTop: 12 },
  glanceCell: {
    flex: 1,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 8,
    padding: 9,
  },
  glanceGap: { marginLeft: 8 },

  section: { marginTop: 20 },
  sectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderBottomWidth: 1,
    borderBottomColor: C.line,
    paddingBottom: 4,
    marginBottom: 9,
  },
  sectionTitle: {
    fontFamily: BOLD,
    fontSize: 12.5,
    lineHeight: 1.25,
    color: C["ube-ink"],
  },

  lead: { fontSize: 10, lineHeight: 1.55, color: C.ink },
  tlRow: { flexDirection: "row" },
  tlDate: { width: 74, fontFamily: BOLD, color: C.ink },
  tlRail: { width: 16, alignItems: "center" },
  tlDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.ube,
    marginTop: 4,
  },
  tlLine: { flexGrow: 1, width: 1, backgroundColor: C.line, marginTop: 2 },
  tlEvent: { flex: 1, paddingBottom: 6 },

  // Entries have no outer border: react-pdf stretches a bordered box
  // that runs onto the next page down to the page's foot.
  entry: { marginBottom: 12 },
  entryHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: C.cloud,
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  cardTitle: {
    fontFamily: BOLD,
    fontSize: 10.5,
    lineHeight: 1.3,
    color: C.ink,
  },
  entryBody: { paddingHorizontal: 10, paddingTop: 9 },
  block: { marginBottom: 8 },
  quote: { fontFamily: ITALIC, color: C.ink },

  pill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    borderWidth: 1.2,
    borderRadius: 6,
    paddingVertical: 2.5,
    paddingHorizontal: 6,
  },
  pillText: {
    fontFamily: BOLD,
    fontSize: 8.5,
    lineHeight: 1.2,
    color: C.ink,
    marginLeft: 4,
  },
  chip: {
    borderRadius: 9,
    paddingVertical: 1.5,
    paddingHorizontal: 7,
    marginLeft: 8,
  },
  chipText: { fontFamily: BOLD, fontSize: 8, lineHeight: 1.2 },

  notice: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: 6,
    padding: 7,
    marginBottom: 8,
  },
  noticeText: { flex: 1, marginLeft: 6, color: C.ink },

  diagram: {
    width: 132,
    marginLeft: 14,
    marginBottom: 8,
    backgroundColor: C.cloud,
    borderRadius: 6,
    padding: 8,
    alignItems: "center",
  },
  diagramWhere: {
    fontFamily: BOLD,
    fontSize: 9,
    color: C.ink,
    marginTop: 4,
  },

  moment: { flexDirection: "row", marginBottom: 3 },
  time: {
    width: 32,
    fontFamily: BOLD,
    fontSize: 8.5,
    color: C["ube-ink"],
    backgroundColor: C["ube-tint"],
    borderRadius: 4,
    textAlign: "center",
    paddingVertical: 1,
    marginRight: 7,
  },
  bullet: { flexDirection: "row", marginBottom: 2 },
  bulletDot: { width: 10, color: C.ube, fontFamily: BOLD },

  th: {
    flexDirection: "row",
    backgroundColor: C.cloud,
    borderRadius: 4,
  },
  tr: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  cell: { paddingVertical: 5, paddingHorizontal: 8 },

  question: { flexDirection: "row", alignItems: "flex-start" },
  number: {
    width: 15,
    height: 15,
    borderRadius: 7.5,
    backgroundColor: C["ube-tint"],
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  numberText: {
    fontFamily: BOLD,
    fontSize: 8,
    lineHeight: 1,
    color: C["ube-ink"],
  },
  answerLine: {
    marginLeft: 23,
    marginBottom: 9,
    height: 14,
    borderBottomWidth: 0.75,
    borderBottomColor: C.line,
    borderBottomStyle: "dashed",
  },

  about: { marginTop: 18, fontSize: 8.5, color: C.muted },

  // Placed from the top: react-pdf 4 drops a page-number (`render`)
  // element anchored with `bottom`, which once left the PDF with no
  // disclaimer at all.
  footer: {
    position: "absolute",
    top: FOOTER_TOP,
    left: 42,
    right: 42,
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: C.line,
    paddingTop: 7,
    fontSize: 7.5,
    lineHeight: 1.4,
    color: C.muted,
  },
  footerPage: { width: 84, alignItems: "flex-end" },
});

/* Icons: Lucide's (ISC licence), the same ones the app's urgency badge
   uses, drawn on their 24-unit grid with 2-unit round strokes. */
const ICONS = {
  siren: {
    paths: [
      "M7 18v-6a5 5 0 1 1 10 0v6",
      "M5 21a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2z",
      "M21 12h1",
      "M18.5 4.5 18 5",
      "M2 12h1",
      "M12 2v1",
      "M4.929 4.929 5.636 5.636",
      "M12 12v6",
    ],
    circles: [],
  },
  clock: {
    paths: ["M12 6v6l4 2"],
    circles: [{ cx: 12, cy: 12, r: 10 }],
  },
  eye: {
    paths: [
      "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",
    ],
    circles: [{ cx: 12, cy: 12, r: 3 }],
  },
  alert: {
    paths: ["M12 8v4", "M12 16h.01"],
    circles: [{ cx: 12, cy: 12, r: 10 }],
  },
} as const;

function Icon({
  name,
  size,
  color,
}: {
  name: keyof typeof ICONS;
  size: number;
  color: string;
}) {
  const { paths, circles } = ICONS[name];
  return (
    <Svg viewBox="0 0 24 24" style={{ width: size, height: size }}>
      {circles.map((c) => (
        <Circle
          key={`${c.cx}-${c.r}`}
          cx={c.cx}
          cy={c.cy}
          r={c.r}
          fill="none"
          stroke={color}
          strokeWidth={2}
        />
      ))}
      {paths.map((d) => (
        <Path
          key={d}
          d={d}
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}

/** The app icon: the white w-paw on ube, as on the home screen. */
function AppIcon({ size }: { size: number }) {
  const { stroke, beans } = PAW_MARK;
  return (
    <Svg viewBox="0 0 512 512" style={{ width: size, height: size }}>
      <Rect width={512} height={512} rx={128} ry={128} fill={C.ube} />
      <G transform={ICON_GLYPH_TRANSFORM}>
        <Polyline
          points={stroke.points}
          fill="none"
          stroke={C.snow}
          strokeWidth={stroke.width}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {beans.map(({ cx, cy, rx, ry, rotate }) => (
          <Ellipse
            key={cx}
            cx={cx}
            cy={cy}
            rx={rx}
            ry={ry}
            transform={`rotate(${rotate} ${cx} ${cy})`}
            fill={C.snow}
          />
        ))}
      </G>
    </Svg>
  );
}

// As in the app's urgency badge: ink text everywhere, and go_now on the
// gumamela tint, since gumamela itself never sits behind small text.
const URGENCY_LOOK: Record<
  Urgency,
  { icon: keyof typeof ICONS; fill: string; edge: string }
> = {
  go_now: { icon: "siren", fill: GUMAMELA_TINT, edge: C.gumamela },
  see_vet_soon: { icon: "clock", fill: C.papaya, edge: C.papaya },
  monitor: { icon: "eye", fill: C.mango, edge: C.mango },
};

/** Urgency the only allowed way: icon, label and colour together. */
function UrgencyPill({ urgency }: { urgency: Urgency }) {
  const look = URGENCY_LOOK[urgency];
  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: look.fill, borderColor: look.edge },
      ]}
    >
      <Icon name={look.icon} size={9} color={C.ink} />
      <Text style={styles.pillText}>{URGENCY_LABELS[urgency]}</Text>
    </View>
  );
}

const STATUS_LOOK: Record<SummaryRecovery["status"], [string, string]> = {
  active: [C["ube-tint"], C["ube-ink"]],
  recovered: [C["calamansi-tint"], C["calamansi-ink"]],
  stopped: [C.cloud, C.muted],
};

function StatusChip({ status }: { status: SummaryRecovery["status"] }) {
  const [fill, ink] = STATUS_LOOK[status];
  return (
    <View style={[styles.chip, { backgroundColor: fill }]}>
      <Text style={[styles.chipText, { color: ink }]}>
        {RECOVERY_STATUS[status]}
      </Text>
    </View>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <Text style={styles.label}>{children}</Text>;
}

function Block({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.block} wrap={false}>
      <Label>{label}</Label>
      {children}
    </View>
  );
}

function Bullet({ children }: { children: ReactNode }) {
  return (
    <View style={styles.bullet} wrap={false}>
      <Text style={styles.bulletDot}>•</Text>
      <Text style={{ flex: 1 }}>{children}</Text>
    </View>
  );
}

function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      {/* Keeps a heading from ending a page with nothing under it. */}
      <View style={styles.sectionHead} wrap={false} minPresenceAhead={70}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {note && <Text style={styles.small}>{note}</Text>}
      </View>
      {children}
    </View>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <Text style={{ color: C.muted }}>{children}</Text>;
}

/** A table with a shaded header row; widths are flex weights. */
function Table({
  head,
  widths,
  rows,
}: {
  head: string[];
  widths: number[];
  rows: { key: string; cells: ReactNode[] }[];
}) {
  return (
    <View>
      <View style={styles.th} wrap={false} minPresenceAhead={24}>
        {head.map((title, index) => (
          <View key={title} style={[styles.cell, { flex: widths[index] }]}>
            <Text style={[styles.label, { marginBottom: 0 }]}>{title}</Text>
          </View>
        ))}
      </View>
      {rows.map((row) => (
        <View key={row.key} style={styles.tr} wrap={false}>
          {row.cells.map((cell, index) => (
            <View key={index} style={[styles.cell, { flex: widths[index] }]}>
              {typeof cell === "string" ? <Text>{cell}</Text> : cell}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

function Fact({
  label,
  value,
  note,
  first,
  style,
}: {
  label: string;
  value: string;
  note?: string;
  first?: boolean;
  style: Style;
}) {
  return (
    <View style={[styles.fact, first ? {} : styles.factDivider, style ?? {}]}>
      <Label>{label}</Label>
      <Text style={styles.factValue}>{value}</Text>
      {note && <Text style={styles.small}>{note}</Text>}
    </View>
  );
}

/** The patient's details, in the order a clinic's intake form asks. */
function Signalment({ pet, at }: { pet: VetSummary["pet"]; at: Date }) {
  const mixed = pet.isMixedBreed && pet.breed !== "Mixed breed";
  return (
    <View style={styles.signalment}>
      <Fact
        first
        label="Species"
        value={pet.species === "dog" ? "Dog" : "Cat"}
        style={{ flex: 0.8 }}
      />
      <Fact
        label="Breed"
        value={pet.breed}
        note={mixed ? "Mixed breed" : undefined}
        style={{ flex: 1.1 }}
      />
      <Fact
        label="Age"
        value={formatAge(pet.birthDate, at)}
        note={`Born ${formatFullDate(pet.birthDate)}, may be an estimate`}
        style={{ flex: 1.7 }}
      />
      <Fact label="Sex" value={SEX_WORDS[pet.sex]} style={{ flex: 0.8 }} />
      {pet.weightKg !== null && (
        <Fact
          label="Weight"
          value={`${pet.weightKg} kg`}
          style={{ flex: 0.8 }}
        />
      )}
    </View>
  );
}

function GlanceCell({
  label,
  first,
  children,
}: {
  label: string;
  first?: boolean;
  children: ReactNode;
}) {
  return (
    <View style={[styles.glanceCell, first ? {} : styles.glanceGap]}>
      <Label>{label}</Label>
      {children}
    </View>
  );
}

/** The newest check, the newest recovery and the next due date, side by side. */
function AtAGlance({ summary, at }: { summary: VetSummary; at: Date }) {
  const check = summary.checks[0];
  const plan = summary.recovery[0];
  const lastCheckIn = plan ? latestCheckIn(plan) : null;
  const due = nextDueRecord(summary.records);
  const overdue = due !== null && daysFrom(at, due.nextDueOn) < 0;

  return (
    <View style={styles.glance} wrap={false}>
      <GlanceCell first label="Latest check">
        {check ? (
          <>
            <UrgencyPill urgency={check.urgency} />
            <Text style={[styles.small, { marginTop: 4 }]}>
              {formatFullDate(manilaDay(check.at))}
              {check.bodyRegion
                ? ` · ${BODY_REGION_LABELS[check.bodyRegion]}`
                : ""}
            </Text>
          </>
        ) : (
          <Empty>None in the last 90 days</Empty>
        )}
      </GlanceCell>
      <GlanceCell label="Recovery">
        {plan ? (
          <>
            <Text style={styles.strong}>{plan.title}</Text>
            <Text style={styles.small}>
              {RECOVERY_STATUS[plan.status]} · started{" "}
              {formatFullDate(plan.startedOn)}
            </Text>
            {lastCheckIn && (
              <Text style={styles.small}>
                Last check-in: {checkInWords(lastCheckIn)}
              </Text>
            )}
          </>
        ) : (
          <Empty>None in the last 90 days</Empty>
        )}
      </GlanceCell>
      <GlanceCell label="Next due">
        {due ? (
          <>
            <Text style={styles.strong}>{due.name}</Text>
            <Text style={styles.small}>
              {formatFullDate(due.nextDueOn)} ·{" "}
              <Text
                style={
                  overdue ? { fontFamily: BOLD, color: C["papaya-ink"] } : {}
                }
              >
                {formatDueIn(due.nextDueOn, at)}
              </Text>
            </Text>
          </>
        ) : (
          <Empty>No due dates recorded</Empty>
        )}
      </GlanceCell>
    </View>
  );
}

/** The region diagram from the page, drawn with the PDF's own shapes. */
function RegionDiagram({ region }: { region: BodyRegion }) {
  const { width, height } = DIAGRAM_VIEWBOX;
  return (
    <View style={styles.diagram}>
      <Label>Where</Label>
      <Svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: 116, height: (116 * height) / width }}
      >
        {DIAGRAM_PARTS.map((part, index) => {
          const picked = part.region === region;
          return (
            <Path
              key={index}
              d={part.d}
              fill={picked ? C.ube : part.far ? C.line : C.snow}
              stroke={picked ? C["ube-ink"] : C.muted}
              strokeWidth={picked ? 2.5 : 1.5}
              strokeLinejoin="round"
            />
          );
        })}
      </Svg>
      <Text style={styles.diagramWhere}>{BODY_REGION_LABELS[region]}</Text>
    </View>
  );
}

// Gumamela is kept for red flags; a bite is flagged in papaya.
const NOTICE_LOOK = {
  urgent: { fill: GUMAMELA_TINT, edge: C.gumamela, icon: C.gumamela },
  attention: { fill: C["papaya-tint"], edge: C.papaya, icon: C["papaya-ink"] },
} as const;

function Notice({
  tone,
  title,
  children,
}: {
  tone: keyof typeof NOTICE_LOOK;
  title: string;
  children: ReactNode;
}) {
  const look = NOTICE_LOOK[tone];
  return (
    <View
      style={[
        styles.notice,
        { backgroundColor: look.fill, borderColor: look.edge },
      ]}
      wrap={false}
    >
      <Icon name="alert" size={11} color={look.icon} />
      <Text style={styles.noticeText}>
        <Text style={{ fontFamily: BOLD }}>{title}. </Text>
        {children}
      </Text>
    </View>
  );
}

function CheckCard({ check }: { check: SummaryCheck }) {
  return (
    // An entry may run onto the next page, but its parts don't split.
    <View style={styles.entry}>
      <View style={styles.entryHead} wrap={false} minPresenceAhead={80}>
        <Text style={styles.cardTitle}>{formatFullDateAndTime(check.at)}</Text>
        <UrgencyPill urgency={check.urgency} />
      </View>
      <View style={styles.entryBody}>
        <View style={{ flexDirection: "row" }} wrap={false}>
          <View style={{ flex: 1 }}>
            {check.redFlags.map((message) => (
              <Notice key={message} tone="urgent" title="Urgent sign">
                {message}
              </Notice>
            ))}
            {check.personBitten && (
              <Notice tone="attention" title="Bite">
                The pet bit a person.
              </Notice>
            )}
            {check.ownerWords && (
              <Block label="The owner said">
                <Text style={styles.quote}>“{check.ownerWords}”</Text>
              </Block>
            )}
            {check.summary && (
              <Block label="What the check saw">
                <Text style={styles.plain}>{check.summary}</Text>
              </Block>
            )}
          </View>
          {check.bodyRegion && <RegionDiagram region={check.bodyRegion} />}
        </View>
        {check.moments.length > 0 && (
          <Block label="Moments in the video">
            {check.moments.map((moment, index) => (
              <View
                key={`${moment.time}-${moment.observation}-${index}`}
                style={styles.moment}
                wrap={false}
              >
                <Text style={styles.time}>{moment.time}</Text>
                <Text style={{ flex: 1 }}>{moment.observation}</Text>
              </View>
            ))}
          </Block>
        )}
        {check.watchFor.length > 0 && (
          <Block label="Watch for">
            {check.watchFor.map((sign) => (
              <Bullet key={sign}>{sign}</Bullet>
            ))}
          </Block>
        )}
      </View>
    </View>
  );
}

const sentence = (words: string) =>
  words.charAt(0).toUpperCase() + words.slice(1);

function RecoveryCard({ plan }: { plan: SummaryRecovery }) {
  return (
    <View style={styles.entry}>
      <View style={styles.entryHead} wrap={false} minPresenceAhead={60}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text style={styles.cardTitle}>{plan.title}</Text>
          <StatusChip status={plan.status} />
        </View>
        <UrgencyPill urgency={plan.urgency} />
      </View>
      <View style={styles.entryBody}>
        <Text style={[styles.small, { marginBottom: 8 }]}>
          Started {formatFullDate(plan.startedOn)}
          {plan.endedOn ? ` · ended ${formatFullDate(plan.endedOn)}` : ""}
        </Text>
        {plan.checkIns.length > 0 && (
          <View style={styles.block}>
            <Table
              head={["Check-in", "Overall", "Eating", "Energy"]}
              widths={[1.6, 1.1, 1, 1]}
              rows={plan.checkIns.map((checkIn, index) => ({
                key: `${checkIn.at}-${index}`,
                cells: [
                  formatFullDateAndTime(checkIn.at),
                  <Text key="trend" style={styles.strong}>
                    {checkIn.trend
                      ? sentence(TREND_WORDS[checkIn.trend])
                      : "Checked in"}
                  </Text>,
                  checkIn.eating ? sentence(EATING_WORDS[checkIn.eating]) : "–",
                  checkIn.energy ? sentence(ENERGY_WORDS[checkIn.energy]) : "–",
                ],
              }))}
            />
          </View>
        )}
        {plan.medications.length > 0 && (
          <Block label="Medicine, as prescribed by the vet and entered by the owner">
            {plan.medications.map((medication) => (
              <Bullet key={`${medication.name}-${medication.startOn}`}>
                {medicationLine(medication)}
              </Bullet>
            ))}
          </Block>
        )}
      </View>
    </View>
  );
}

const RECORD_ORDER: readonly RecordKind[] = [
  "vaccine",
  "deworming",
  "vet_visit",
];

function RecordsTable({
  records,
  at,
}: {
  records: VetSummary["records"];
  at: Date;
}) {
  const sorted = RECORD_ORDER.flatMap((kind) =>
    records.filter((record) => record.kind === kind),
  );
  return (
    <Table
      head={["Record", "Type", "Given", "Next due"]}
      widths={[1.7, 0.9, 1, 1.3]}
      rows={sorted.map((record, index) => {
        const overdue =
          record.nextDueOn !== null && daysFrom(at, record.nextDueOn) < 0;
        return {
          key: `${record.kind}-${record.name}-${record.givenOn}-${index}`,
          cells: [
            <Text key="name" style={styles.strong}>
              {record.name}
            </Text>,
            RECORD_KIND_WORDS[record.kind],
            formatFullDate(record.givenOn),
            record.nextDueOn ? (
              <View key="due">
                <Text>{formatFullDate(record.nextDueOn)}</Text>
                <Text
                  style={[
                    styles.small,
                    overdue ? { fontFamily: BOLD, color: C["papaya-ink"] } : {},
                  ]}
                >
                  {formatDueIn(record.nextDueOn, at)}
                </Text>
              </View>
            ) : (
              <Text key="due" style={{ color: C.muted }}>
                –
              </Text>
            ),
          ],
        };
      })}
    />
  );
}

/** Numbered questions, each with a line for the vet's answer. */
function Questions({
  groups,
}: {
  groups: { label: string | null; questions: string[] }[];
}) {
  // Numbering runs on from one group to the next.
  const starts = groups.map((_, index) =>
    groups.slice(0, index).reduce((sum, g) => sum + g.questions.length, 1),
  );
  return (
    <>
      {groups.map((group, groupIndex) => (
        <View key={group.label ?? "questions"}>
          {group.questions.map((question, index) => (
            // The group's label stays on the page with its first question.
            <View key={`${question}-${index}`} wrap={false}>
              {group.label && index === 0 && <Label>{group.label}</Label>}
              <View style={styles.question}>
                <View style={styles.number}>
                  <Text style={styles.numberText}>
                    {starts[groupIndex]! + index}
                  </Text>
                </View>
                <Text style={[styles.plain, { flex: 1 }]}>{question}</Text>
              </View>
              <View style={styles.answerLine} />
            </View>
          ))}
        </View>
      ))}
    </>
  );
}

/** The summary laid out as PDF pages. */
export function SummaryPdf({ summary }: { summary: VetSummary }) {
  const at = new Date(summary.preparedAt);
  const preparedOn = formatFullDate(manilaDay(at));
  const { pet, written } = summary;

  const questionGroups = [
    {
      label: "Prepared with the summary",
      questions: written?.questionsForVet ?? [],
    },
    { label: "Added by the owner", questions: summary.ownerQuestions },
  ].filter((group) => group.questions.length > 0);
  // A label only helps when both kinds are there.
  const questions = questionGroups.map((group) => ({
    ...group,
    label: questionGroups.length > 1 ? group.label : null,
  }));

  return (
    <Document
      title={`Vet summary: ${pet.name}`}
      author="Pawgaling"
      language="en"
    >
      <Page size="A4" style={styles.page}>
        <Text
          style={styles.runningHead}
          fixed
          render={({ pageNumber }) =>
            pageNumber > 1
              ? `Vet summary: ${pet.name} · prepared ${preparedOn}`
              : ""
          }
        />

        <View style={styles.letterhead}>
          <View style={styles.brand}>
            <AppIcon size={30} />
            <View style={{ marginLeft: 10 }}>
              <Text style={styles.docTitle}>Vet summary</Text>
              <Text style={styles.small}>
                From the owner&apos;s records in Pawgaling
              </Text>
            </View>
          </View>
          <View style={styles.prepared}>
            <Label>Prepared</Label>
            <Text style={styles.strong}>{preparedOn}</Text>
          </View>
        </View>
        <View style={styles.rule} />

        <Text style={styles.petName}>{pet.name}</Text>
        <Signalment pet={pet} at={at} />
        <AtAGlance summary={summary} at={at} />

        {written && (
          <Section title="Summary" note={writtenBy(written)}>
            <Text style={styles.lead}>{written.overview}</Text>
            {written.timeline.length > 0 && (
              <View style={{ marginTop: 10 }}>
                <Label>Timeline</Label>
                {written.timeline.map((line, index) => (
                  <View
                    key={`${line.date}-${line.event}-${index}`}
                    style={styles.tlRow}
                    wrap={false}
                  >
                    <Text style={styles.tlDate}>
                      {formatFullDate(line.date)}
                    </Text>
                    <View style={styles.tlRail}>
                      <View style={styles.tlDot} />
                      {index < written.timeline.length - 1 && (
                        <View style={styles.tlLine} />
                      )}
                    </View>
                    <Text style={styles.tlEvent}>{line.event}</Text>
                  </View>
                ))}
              </View>
            )}
          </Section>
        )}

        <Section title="Symptom checks" note="Last 90 days, newest first">
          {summary.checks.length === 0 ? (
            <Empty>No symptom checks in the last 90 days.</Empty>
          ) : (
            summary.checks.map((check, index) => (
              <CheckCard key={`${check.at}-${index}`} check={check} />
            ))
          )}
        </Section>

        <Section title="Recovery" note="Last 90 days, newest first">
          {summary.recovery.length === 0 ? (
            <Empty>No recovery plan in the last 90 days.</Empty>
          ) : (
            summary.recovery.map((plan, index) => (
              <RecoveryCard
                key={`${plan.title}-${plan.startedOn}-${index}`}
                plan={plan}
              />
            ))
          )}
        </Section>

        <Section
          title="Health records"
          note="Vaccines, deworming and vet visits"
        >
          {summary.records.length === 0 ? (
            <Empty>No vaccines, deworming or vet visits recorded.</Empty>
          ) : (
            <RecordsTable records={summary.records} at={at} />
          )}
        </Section>

        {questions.length > 0 && (
          <Section title="Questions for the vet">
            <Questions groups={questions} />
          </Section>
        )}

        <Text style={styles.about}>
          Pawgaling is a companion to veterinary care: it doesn&apos;t diagnose
          or prescribe. Times are Philippine time.
        </Text>

        <View style={styles.footer} fixed>
          <View style={{ flex: 1, paddingRight: 18 }}>
            <Text>{DISCLAIMER_EN}</Text>
            <Text style={{ fontFamily: ITALIC }}>{DISCLAIMER_FIL}</Text>
          </View>
          <View style={styles.footerPage}>
            <Text style={{ fontFamily: BOLD, color: C["ube-ink"] }}>
              pawgaling.app
            </Text>
            <Text
              render={({ pageNumber, totalPages }) =>
                `Page ${pageNumber} of ${totalPages}`
              }
            />
          </View>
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

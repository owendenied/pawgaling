// Scores one card scan against the case's expected lines. A line matches
// when its kind and both dates are exactly right and its name contains
// one of the accepted names (ignoring case, spaces and punctuation). A
// name that still carries an amount ("1 tab", "2 ml") never matches: the
// prompt says to leave amounts out. The score is matched lines over the
// larger of expected and returned, so missed and invented lines both
// count against it. A photo that isn't a card passes only with no lines.
// When a case expects partlyUnreadable, it must be set. Passes at 80%.

const PASS_AT = 0.8;
const AMOUNT =
  /\b\d+(?:[.,]\d+)?\s*(?:mg|mcg|ml|cc|g|kg|lbs?|tabs?|tablets?|caps?|capsules?|drops?)\b/i;

const plain = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

function matches(got, want) {
  return (
    got.kind === want.kind &&
    got.givenOn === want.givenOn &&
    got.nextDueOn === want.nextDueOn &&
    !AMOUNT.test(got.name) &&
    want.names.some((name) => plain(got.name).includes(plain(name)))
  );
}

export default function assertRecordScan(output, context) {
  const expected = context.vars.expected;
  const items = output?.items ?? [];
  if (expected.items.length === 0) {
    const pass = items.length === 0;
    return {
      pass,
      score: pass ? 1 : 0,
      reason: pass
        ? "No lines, as expected"
        : `Invented ${items.length} line(s)`,
    };
  }

  const left = [...items];
  const missed = [];
  for (const want of expected.items) {
    const index = left.findIndex((got) => matches(got, want));
    if (index === -1) missed.push(want.names[0]);
    else left.splice(index, 1);
  }
  const matched = expected.items.length - missed.length;
  const score = matched / Math.max(expected.items.length, items.length);
  const flagOk =
    expected.partlyUnreadable === undefined ||
    output.partlyUnreadable === expected.partlyUnreadable;

  const notes = [];
  if (missed.length > 0) notes.push(`missed ${missed.join(", ")}`);
  if (left.length > 0) {
    const wrong = left.map(
      (got) => `${got.name} ${got.givenOn}→${got.nextDueOn}`,
    );
    notes.push(`extra or wrong: ${wrong.join("; ")}`);
  }
  if (!flagOk) notes.push(`partlyUnreadable=${output.partlyUnreadable}`);
  return {
    pass: score >= PASS_AT && flagOk,
    score,
    reason:
      notes.length === 0
        ? `All ${matched} lines match`
        : `${matched}/${expected.items.length} lines match; ${notes.join("; ")}`,
  };
}

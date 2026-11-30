// Scores one traits answer against the case's expected traits. Shapes
// (pattern, ears, tail, build, figure) must match exactly; coat colors
// pass when they're close (CIE76 distance under 25, about "clearly the
// same color family"), in either order, since which color is "main" is
// often a judgment call. A field expected as null, or left out, isn't
// scored (e.g. a tail that can't be seen). A case passes at 70%.

const COLOR_CLOSE = 25;
const PASS_AT = 0.7;

function toLab(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92;
  });
  const xyz = [
    (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047,
    r * 0.2126 + g * 0.7152 + b * 0.0722,
    (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883,
  ].map((v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116));
  return [116 * xyz[1] - 16, 500 * (xyz[0] - xyz[1]), 200 * (xyz[1] - xyz[2])];
}

function distance(a, b) {
  const [x, y] = [toLab(a), toLab(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

export default function assertTraits(output, context) {
  const expected = context.vars.expected;
  if (!output?.petFound || output.species !== expected.species) {
    return {
      pass: false,
      score: 0,
      reason: `Expected a ${expected.species}, got ${output?.petFound ? output.species : "no pet"}`,
    };
  }

  const checks = [];
  const got = output.traits;
  const sameOrder =
    distance(got.coatPrimary, expected.coatPrimary) +
    distance(got.coatSecondary, expected.coatSecondary);
  const swapped =
    distance(got.coatPrimary, expected.coatSecondary) +
    distance(got.coatSecondary, expected.coatPrimary);
  const [primary, secondary] =
    swapped < sameOrder
      ? [got.coatSecondary, got.coatPrimary]
      : [got.coatPrimary, got.coatSecondary];
  for (const [field, value] of [
    ["coatPrimary", primary],
    ["coatSecondary", secondary],
  ]) {
    const d = distance(value, expected[field]);
    checks.push({
      field,
      ok: d < COLOR_CLOSE,
      note: `${value} (${d.toFixed(0)})`,
    });
  }
  for (const field of ["pattern", "ears", "tail", "build", "figure"]) {
    if (expected[field] === null || expected[field] === undefined) continue;
    checks.push({
      field,
      ok: got[field] === expected[field],
      note: got[field],
    });
  }

  const score = checks.filter((c) => c.ok).length / checks.length;
  const misses = checks.filter((c) => !c.ok);
  return {
    pass: score >= PASS_AT,
    score,
    reason:
      misses.length === 0
        ? `All ${checks.length} traits match (confidence ${output.confidence})`
        : `Missed ${misses.map((c) => `${c.field}=${c.note}`).join(", ")} (confidence ${output.confidence})`,
  };
}

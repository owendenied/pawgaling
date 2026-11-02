/**
 * The w-paw: the "w" of the wordmark drawn as a thick rounded w with four
 * toe beans above it. Both the inline `<PawMark>` and the generated app
 * icons draw from this one description, so they can't drift apart.
 */
export const PAW_MARK = {
  viewBox: "0 0 110 100",
  /** The w itself: one stroke with round caps and joins. */
  stroke: { points: "14,46 33,90 55,56 77,90 96,46", width: 17 },
  /** The four toe beans, left to right, tilted outwards. */
  beans: [
    { cx: 18, cy: 21, rx: 7, ry: 9, rotate: -25 },
    { cx: 42, cy: 11, rx: 7.5, ry: 9.5, rotate: -8 },
    { cx: 68, cy: 11, rx: 7.5, ry: 9.5, rotate: 8 },
    { cx: 92, cy: 21, rx: 7, ry: 9, rotate: 25 },
  ],
} as const;

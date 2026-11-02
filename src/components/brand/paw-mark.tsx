import { PAW_MARK } from "@/lib/design/paw-mark";

/**
 * The w-paw glyph, drawn in the current text color. Decorative: whatever
 * contains it carries the accessible name.
 */
export function PawMark({ className }: { className?: string }) {
  const { viewBox, stroke, beans } = PAW_MARK;
  return (
    <svg
      viewBox={viewBox}
      aria-hidden
      focusable="false"
      className={className}
      fill="currentColor"
    >
      <polyline
        points={stroke.points}
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke.width}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {beans.map(({ cx, cy, rx, ry, rotate }) => (
        <ellipse
          key={cx}
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          transform={`rotate(${rotate} ${cx} ${cy})`}
        />
      ))}
    </svg>
  );
}

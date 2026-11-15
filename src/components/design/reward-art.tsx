import { cn } from "@/lib/utils";

/*
 * The reward system's two drawings, flat inline SVG from the tokens: the
 * araw (a mango sun: "araw" is both "sun" and "day", so it stands for a
 * streak) and the trophy at the end of a recovery path. Decorative; the
 * text beside them carries the meaning.
 */

/** The araw: a mango sun with a darker rim and short round rays. */
export function Araw({ className }: { className?: string }) {
  const rays = Array.from({ length: 8 }, (_, index) => index * 45);
  return (
    <svg
      aria-hidden
      viewBox="0 0 32 32"
      className={cn("size-7", className)}
      focusable="false"
    >
      {rays.map((angle) => (
        <rect
          key={angle}
          x="14.5"
          y="1.5"
          width="3"
          height="6"
          rx="1.5"
          fill="var(--color-mango-edge)"
          transform={`rotate(${angle} 16 16)`}
        />
      ))}
      <circle cx="16" cy="16" r="9" fill="var(--color-mango-edge)" />
      <circle cx="16" cy="15" r="8" fill="var(--color-mango)" />
      <circle
        cx="13"
        cy="12.5"
        r="2.2"
        fill="var(--color-white)"
        opacity="0.55"
      />
    </svg>
  );
}

/** The trophy at the end of the path: mango cup, darker shade, round base. */
export function Trophy({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 48 48"
      className={cn("size-12", className)}
      focusable="false"
    >
      <path d="M14 9h20v9a10 10 0 0 1-20 0z" fill="var(--color-mango)" />
      <path d="M24 9h10v9a10 10 0 0 1-10 10z" fill="var(--color-mango-edge)" />
      <path
        d="M14 12H9.5a1.5 1.5 0 0 0-1.5 1.5c0 4 2.7 7 6.5 7.4M34 12h4.5a1.5 1.5 0 0 1 1.5 1.5c0 4-2.7 7-6.5 7.4"
        fill="none"
        stroke="var(--color-mango-edge)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <rect x="21" y="27" width="6" height="7" fill="var(--color-mango-edge)" />
      <rect
        x="15"
        y="33"
        width="18"
        height="6"
        rx="3"
        fill="var(--color-mango)"
      />
      <rect
        x="15"
        y="36"
        width="18"
        height="3"
        rx="1.5"
        fill="var(--color-mango-edge)"
      />
      <path
        d="m24 13 1.6 3.2 3.5.5-2.5 2.5.6 3.5-3.2-1.7-3.2 1.7.6-3.5-2.5-2.5 3.5-.5z"
        fill="var(--color-white)"
        opacity="0.85"
      />
    </svg>
  );
}

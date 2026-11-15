import type { Species } from "@/lib/types/common";
import { cn } from "@/lib/utils";

/**
 * A drawn dog or cat face for the species cards: flat fills from the scene
 * tokens, three tones per face, lit from the top left. Decoration only;
 * the card's label names the species.
 */
export function SpeciesFace({
  species,
  className,
}: {
  species: Species;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 64 64"
      className={cn("size-14 md:size-16", className)}
    >
      {species === "dog" ? (
        <>
          {/* Floppy ears behind the head. */}
          <path
            d="M14 18c-6 2-9 12-7 22 1 5 7 6 9 1l4-16z"
            fill="var(--color-wood)"
          />
          <path
            d="M50 18c6 2 9 12 7 22-1 5-7 6-9 1l-4-16z"
            fill="var(--color-wood)"
          />
          <ellipse cx="32" cy="34" rx="19" ry="20" fill="var(--color-planks)" />
          <ellipse
            cx="32"
            cy="44"
            rx="11"
            ry="8.5"
            fill="var(--color-muzzle)"
          />
          <circle cx="24.5" cy="31" r="2.6" fill="var(--color-ink)" />
          <circle cx="39.5" cy="31" r="2.6" fill="var(--color-ink)" />
          <ellipse cx="32" cy="40" rx="3.6" ry="2.6" fill="var(--color-ink)" />
          <path
            d="M32 42.5v3.2M28.5 47c2 1.6 5 1.6 7 0"
            fill="none"
            stroke="var(--color-ink)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          {/* Pointed ears, then the head over them. */}
          <path d="M13 30 15 8l15 12z" fill="var(--color-banig-shade)" />
          <path d="M51 30 49 8 34 20z" fill="var(--color-banig-shade)" />
          <path d="M17 24 18 14l7 6z" fill="var(--color-tongue)" />
          <path d="M47 24 46 14l-7 6z" fill="var(--color-tongue)" />
          <ellipse
            cx="32"
            cy="36"
            rx="20"
            ry="18"
            fill="var(--color-banig-shade)"
          />
          {/* Tabby stripes on the brow. */}
          <path
            d="M32 19v6M26 20l1.5 5M38 20l-1.5 5"
            fill="none"
            stroke="var(--color-pot-rim)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <ellipse
            cx="32"
            cy="44"
            rx="9.5"
            ry="6.5"
            fill="var(--color-muzzle)"
          />
          <ellipse cx="24.5" cy="34" rx="2.4" ry="3" fill="var(--color-ink)" />
          <ellipse cx="39.5" cy="34" rx="2.4" ry="3" fill="var(--color-ink)" />
          <path d="M29.5 40h5l-2.5 2.6z" fill="var(--color-tongue)" />
          <path
            d="M32 42.6v1.8M29 46c1.6 1.2 4.4 1.2 6 0"
            fill="none"
            stroke="var(--color-ink)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

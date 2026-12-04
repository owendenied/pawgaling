/*
 * Text fields: 52px tall, a 16px radius, a white fill and a 2px `input`
 * border (3.5:1, so the field can be seen without colour). Focus turns
 * the border ube and draws the ring. Errors keep the ink border with an
 * alert icon beside the message; never red. Labels sit above in Nunito
 * 800.
 */
export const FIELD =
  "block h-[52px] w-full rounded-2xl border-2 border-input bg-snow px-4 text-[17px] font-semibold text-ink outline-hidden placeholder:font-medium placeholder:text-muted focus:border-ube focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid disabled:cursor-not-allowed disabled:bg-line disabled:text-muted aria-invalid:border-ink";

/** A multi-line field: the same look, taller, with room to write. */
export const TEXTAREA =
  "block min-h-32 w-full resize-y rounded-2xl border-2 border-input bg-snow px-4 py-3 text-[17px] leading-relaxed font-semibold text-ink outline-hidden placeholder:font-medium placeholder:text-muted focus:border-ube focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid aria-invalid:border-ink";

/** The label above a field. */
export const FIELD_LABEL = "mb-2 block text-[15px] font-extrabold text-ink";

/** A hint under a field. */
export const FIELD_HINT = "mt-1.5 block text-[14px] font-semibold text-muted";

/**
 * The new look's text field: white, a 2px `input` rim drawn inside (so
 * it never shifts the layout), and on focus an ube rim with a soft ube
 * glow. 54px tall, 16px bold, so phones don't zoom in.
 */
export const LAMBING_FIELD =
  "block h-[54px] w-full rounded-2xl bg-snow px-4 text-[16px] font-bold text-ink shadow-[inset_0_0_0_2px_var(--color-input)] outline-hidden transition-shadow duration-150 placeholder:font-semibold placeholder:text-muted focus:shadow-[inset_0_0_0_2px_var(--color-ube),0_0_0_4px_var(--color-ube-tint)] disabled:cursor-not-allowed disabled:bg-paper disabled:text-muted aria-invalid:shadow-[inset_0_0_0_2px_var(--color-ink)]";

/**
 * The new look's text area: flat white with a ring that turns ube and
 * glows on focus. The ring stays the `input` token, so the field can be
 * seen without colour.
 */
export const LAMBING_TEXTAREA =
  "block min-h-[120px] w-full resize-y rounded-2xl bg-snow px-4 py-3.5 text-[16px] leading-normal font-bold text-ink shadow-[inset_0_0_0_2px_var(--color-input)] outline-hidden transition-shadow duration-150 placeholder:font-semibold placeholder:text-muted focus:shadow-[inset_0_0_0_2px_var(--color-ube),0_0_0_4px_var(--color-ube-tint)]";

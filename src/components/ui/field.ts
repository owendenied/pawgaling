/*
 * Text fields: 52px tall, a 16px radius, a cloud fill and a 2px `input`
 * border (3.5:1, so the field can be seen without colour). Focus turns
 * the border ube and draws the ring. Errors keep the ink border with an
 * alert icon beside the message; never red. Labels sit above in Nunito
 * 800.
 */
export const FIELD =
  "block h-[52px] w-full rounded-2xl border-2 border-input bg-cloud px-4 text-[17px] font-semibold text-ink outline-hidden placeholder:font-medium placeholder:text-muted focus:border-ube focus:bg-snow focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid disabled:cursor-not-allowed disabled:bg-line disabled:text-muted aria-invalid:border-ink";

/** A multi-line field: the same look, taller, with room to write. */
export const TEXTAREA =
  "block min-h-32 w-full resize-y rounded-2xl border-2 border-input bg-cloud px-4 py-3 text-[17px] leading-relaxed font-semibold text-ink outline-hidden placeholder:font-medium placeholder:text-muted focus:border-ube focus:bg-snow focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid aria-invalid:border-ink";

/** The label above a field. */
export const FIELD_LABEL = "mb-2 block text-[15px] font-extrabold text-ink";

/** A hint under a field. */
export const FIELD_HINT = "mt-1.5 block text-sm font-semibold text-muted";

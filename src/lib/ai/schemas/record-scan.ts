import { z } from "zod";

import { recordKindSchema } from "@/lib/types/records";

/**
 * What the vaccine or deworming card scan must return: one item per line
 * on the card. The owner confirms or edits each field before saving.
 * No names, addresses or clinic details are read from the card.
 *
 * Dates are plain strings here, not `dateSchema`: one misread date
 * mustn't fail the whole card. `cleanRecordScan` keeps only real dates
 * and leaves the rest for the owner to type.
 */
export const recordScanOutputSchema = z.object({
  items: z.array(
    z.object({
      kind: recordKindSchema,
      /** The vaccine or deworming as written, e.g. "Anti-rabies". */
      name: z.string(),
      /** "YYYY-MM-DD", or null when the date can't be read. */
      givenOn: z.string().nullable(),
      nextDueOn: z.string().nullable(),
    }),
  ),
  /** True when parts of the card couldn't be read at all. */
  partlyUnreadable: z.boolean(),
});
export type RecordScanOutput = z.infer<typeof recordScanOutputSchema>;

import { z } from "zod";

import { dateSchema } from "@/lib/types/common";
import { recordKindSchema } from "@/lib/types/records";

/**
 * What the vaccine or deworming card scan must return: one item per line
 * on the card. The owner confirms or edits each field before saving.
 * No names, addresses or clinic details are read from the card.
 */
export const recordScanOutputSchema = z.object({
  items: z.array(
    z.object({
      kind: recordKindSchema,
      /** The vaccine or product as written, e.g. "Anti-rabies". */
      name: z.string().min(1),
      /** Null when the date can't be read. */
      givenOn: dateSchema.nullable(),
      nextDueOn: dateSchema.nullable(),
    }),
  ),
  /** True when parts of the card couldn't be read at all. */
  partlyUnreadable: z.boolean(),
});
export type RecordScanOutput = z.infer<typeof recordScanOutputSchema>;

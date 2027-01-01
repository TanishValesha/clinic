import { z } from "zod";

import { pastDaySchema, rupeesSchema } from "@/lib/validations/money.schema";

/** An old due that is entered by hand. Visits add their own charge. */
export const createChargeSchema = z.object({
  // Made by the form, one per due, and becomes the ID of the charge. Sending
  // it again never adds the due twice.
  requestId: z.uuid(),

  patientId: z.uuid(),

  amount: rupeesSchema.positive("Amount must be greater than zero"),

  // Since when it is owed
  chargeDate: pastDaySchema,

  note: z.string().trim().max(500).nullable().optional(),
});

export const updateDiscountSchema = z.object({
  discount: rupeesSchema,
});

export const chargeIdSchema = z.uuid();

export type CreateChargeInput = z.infer<typeof createChargeSchema>;

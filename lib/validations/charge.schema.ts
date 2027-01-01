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

const reasonSchema = z.string().trim().max(200).nullable().optional();

/** What is left out stays as it is. */
export const updateChargeSchema = z.object({
  amount: rupeesSchema.positive("Amount must be greater than zero").optional(),
  discount: rupeesSchema,
  reason: reasonSchema,
});

/** The charge of a completed visit that has none. */
export const addVisitChargeSchema = z
  .object({
    amount: rupeesSchema.positive("Amount must be greater than zero"),
    discount: rupeesSchema,
    reason: reasonSchema,
  })
  .refine(({ amount, discount }) => discount <= amount, {
    path: ["discount"],
    message: "The discount can't be more than the charge",
  });

export const chargeIdSchema = z.uuid();

export type CreateChargeInput = z.infer<typeof createChargeSchema>;
export type UpdateChargeInput = z.infer<typeof updateChargeSchema>;
export type AddVisitChargeInput = z.infer<typeof addVisitChargeSchema>;

import { z } from "zod";

import { pastDaySchema, rupeesSchema } from "@/lib/validations/money.schema";

export const paymentModes = ["UPI", "CASH", "CARD", "BANK"] as const;

export const createPaymentSchema = z.object({
  // Made by the form, one per payment. Sending it again never records the
  // payment twice.
  requestId: z.uuid(),

  patientId: z.uuid(),

  // The visit that is paid for. Without it, the oldest unpaid one is cleared
  // first.
  chargeId: z.uuid().nullable().optional(),

  // One part, or one for each mode when it is split, such as Cash + UPI
  parts: z
    .array(
      z.object({
        mode: z.enum(paymentModes),
        amount: rupeesSchema.positive("Amount must be greater than zero"),
      })
    )
    .min(1, "Enter an amount")
    .refine(
      (parts) =>
        new Set(parts.map((part) => part.mode)).size === parts.length,
      "Each payment mode can only be used once"
    ),

  paymentDate: pastDaySchema,

  note: z.string().trim().max(500).nullable().optional(),
});

export const cancelPaymentSchema = z.object({
  reason: z.string().trim().min(1, "Reason is required").max(500),
});

export const getPaymentsQuerySchema = z.object({
  // Today when it is left out
  date: z.iso.date().optional(),
});

export const paymentIdSchema = z.uuid();

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;

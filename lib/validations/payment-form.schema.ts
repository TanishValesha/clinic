import { z } from "zod";

import { todayInIndia } from "@/lib/days";
import { formatRupees } from "@/lib/patients";
import type { CreatePaymentInput } from "@/lib/validations/payment.schema";

export const formModes = ["UPI", "CASH", "CARD", "BANK", "SPLIT"] as const;

export type FormMode = (typeof formModes)[number];

/** The form's rules. `pendingFor` gives what is owed for the chosen visit. */
export const paymentFormSchema = (pendingFor: (chargeId: string) => number) =>
  z
    .object({
      /** Empty for all pending visits. */
      chargeId: z.string(),
      amount: z.string(),
      mode: z.enum(formModes),
      /** Only used when the payment is split. */
      cash: z.string(),
      upi: z.string(),
      date: z
        .string()
        .min(1, "Choose a date")
        .refine((day) => day <= todayInIndia(), "Date can’t be in the future"),
      note: z.string().max(500, "Keep the note under 500 characters"),
    })
    .superRefine(({ chargeId, amount, mode, cash, upi }, context) => {
      const pending = pendingFor(chargeId);

      if (!Number(amount)) {
        context.addIssue({
          code: "custom",
          path: ["amount"],
          message: "Enter the amount received",
        });
      } else if (Number(amount) > pending) {
        context.addIssue({
          code: "custom",
          path: ["amount"],
          message: tooMuch(pending),
        });
      } else if (mode === "SPLIT" && (!Number(cash) || !Number(upi))) {
        context.addIssue({
          code: "custom",
          path: ["cash"],
          message: "Enter both a cash and a UPI amount",
        });
      }
    });

export type PaymentFormValues = z.infer<ReturnType<typeof paymentFormSchema>>;

export const tooMuch = (pending: number) =>
  `Only ${formatRupees(pending)} is pending`;

export function toPaymentInput(
  values: PaymentFormValues,
  patientId: string,
  requestId: string
): CreatePaymentInput {
  const { mode } = values;

  return {
    requestId,
    patientId,
    chargeId: values.chargeId || null,
    parts:
      mode === "SPLIT"
        ? [
            { mode: "CASH", amount: Number(values.cash) },
            { mode: "UPI", amount: Number(values.upi) },
          ]
        : [{ mode, amount: Number(values.amount) }],
    paymentDate: values.date,
    note: values.note.trim() || null,
  };
}

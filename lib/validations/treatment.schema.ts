import { z } from "zod";

export const createTreatmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Treatment name must contain at least 2 characters")
    .max(150),

  description: z
    .string()
    .trim()
    .max(1000)
    .optional(),

  price: z
    .number()
    .positive("Price must be greater than zero")
    .max(99999999.99)
    .refine(
      (price) =>
        Math.abs(price * 100 - Math.round(price * 100)) <
        0.000001,
      "Price can have at most two decimal places"
    ),
});

export const updateTreatmentSchema =
  createTreatmentSchema.partial().refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required"
  );

export const updateTreatmentStatusSchema = z.object({
  isActive: z.boolean(),
});

export type CreateTreatmentInput =
  z.infer<typeof createTreatmentSchema>;

export type UpdateTreatmentInput =
  z.infer<typeof updateTreatmentSchema>;
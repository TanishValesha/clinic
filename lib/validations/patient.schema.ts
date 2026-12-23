
import { z } from "zod";

const genderValues = ["MALE", "FEMALE", "OTHER"] as const;

const bloodGroupValues = [
  "A_POS",
  "A_NEG",
  "B_POS",
  "B_NEG",
  "AB_POS",
  "AB_NEG",
  "O_POS",
  "O_NEG",
] as const;

const medicalConditionValues = [
  "BP",
  "DIABETES",
  "THYROID",
  "ASTHMA",
  "HEART_DISEASE",
  "PCOS",
  "KELOID_TENDENCY",
  "OTHER",
] as const;

export const createPatientSchema = z.object({
  name: z.string().trim().min(2).max(255),
  phone: z.string().regex(/^\d{10}$/, "Enter a valid 10-digit phone number"),
  email: z.email().nullable().optional(),
  gender: z.enum(genderValues),
  birthdate: z.iso.date().nullable().optional(),
  bloodGroup: z.enum(bloodGroupValues).nullable().optional(),
  locality: z.string().trim().max(255).nullable().optional(),
  medicalNotes: z.string().nullable().optional(),
  allergies: z.string().nullable().optional(),
  medicalHistory: z.array(z.enum(medicalConditionValues)).optional(),
  currentMeds: z.string().nullable().optional(),
  whatsappOptOut: z.boolean().optional(),
  isArchived: z.boolean().optional(),
});

export const updatePatientSchema = createPatientSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export const patientIdSchema = z.string().uuid();

export type CreatePatientInput = z.infer<typeof createPatientSchema>;
export type UpdatePatientInput = z.infer<typeof updatePatientSchema>;


import { z } from "zod";

export const createAppointmentSchema = z.object({
  patientId: z.string().uuid(),

  treatmentIds: z
    .array(z.string().uuid())
    .min(1, "Select at least one treatment")
    .refine(
      (ids) => new Set(ids).size === ids.length,
      "Duplicate treatments are not allowed"
    ),

  appointmentDate: z.iso.date(),

  // Accept both HH:mm and HH:mm:ss
  appointmentTime: z
    .string()
    .regex(
      /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/,
      "Invalid appointment time"
    ),

  additionalNotes: z.string().trim().nullable().optional(),

  isWalkIn: z.boolean().optional(),

  isOnline: z.boolean().optional(),
});

export const rescheduleAppointmentSchema =
  createAppointmentSchema.pick({
    appointmentDate: true,
    appointmentTime: true,
  });

export const updateAppointmentStatusSchema = z.object({
  status: z.enum([
    "SCHEDULED",
    "ARRIVED",
    "COMPLETED",
    "CANCELLED",
    "NO_SHOW",
  ]),

  cancellationReason: z.string().trim().nullable().optional(),
}).refine(
  (data) =>
    data.status !== "CANCELLED" ||
    Boolean(data.cancellationReason?.trim()),
  {
    message: "Cancellation reason is required",
    path: ["cancellationReason"],
  }
);

export const appointmentIdSchema = z.string().uuid();

export type CreateAppointmentInput = z.infer<
  typeof createAppointmentSchema
>;

export type UpdateAppointmentStatusInput = z.infer<
  typeof updateAppointmentStatusSchema
>;

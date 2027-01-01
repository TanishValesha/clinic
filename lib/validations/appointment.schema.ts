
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

export const updateAppointmentDetailsSchema =
  createAppointmentSchema
    .pick({
      treatmentIds: true,
      additionalNotes: true,
    })
    .partial()
    .refine(
      (data) => Object.keys(data).length > 0,
      "Provide treatmentIds or additionalNotes"
    );

export const getAppointmentsQuerySchema = z
  .object({
    date: z.iso.date().optional(),
    startDate: z.iso.date().optional(),
    endDate: z.iso.date().optional(),
    status: z
      .enum([
        "SCHEDULED",
        "ARRIVED",
        "COMPLETED",
        "CANCELLED",
        "NO_SHOW",
      ])
      .optional(),
    patientId: z.string().uuid().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    order: z.enum(["asc", "desc"]).default("asc"),
  })
  .refine(
    (query) =>
      !query.date || (!query.startDate && !query.endDate),
    {
      message: "Use either date or startDate/endDate, not both",
      path: ["date"],
    }
  )
  .refine(
    (query) =>
      !query.startDate ||
      !query.endDate ||
      query.startDate <= query.endDate,
    {
      message: "startDate must not be after endDate",
      path: ["startDate"],
    }
  )
  .transform((query) => ({
    ...query,
    // A single-day view should show the whole day by default
    limit: query.limit ?? (query.date ? 100 : 10),
  }));

export const REMARK_LENGTH = 1000;

const remarkSchema = z.string().trim().max(REMARK_LENGTH).nullable();

/** An empty remark removes it. */
export const updateRemarkSchema = z.object({ remark: remarkSchema });

export const updateAppointmentStatusSchema = z.object({
  status: z.enum([
    "SCHEDULED",
    "ARRIVED",
    "COMPLETED",
    "CANCELLED",
    "NO_SHOW",
  ]),

  cancellationReason: z.string().trim().nullable().optional(),

  // Only kept when the visit is completed
  completionRemark: remarkSchema.optional(),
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

export type UpdateAppointmentDetailsInput = z.infer<
  typeof updateAppointmentDetailsSchema
>;

export type GetAppointmentsQuery = z.infer<
  typeof getAppointmentsQuerySchema
>;

export type UpdateAppointmentStatusInput = z.infer<
  typeof updateAppointmentStatusSchema
>;

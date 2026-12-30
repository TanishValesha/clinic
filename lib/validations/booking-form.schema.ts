import { z } from "zod";

import { isPastTime } from "@/lib/booking";
import { todayInIndia } from "@/lib/days";
import { isTime, timeInIndia } from "@/lib/times";
import type { CreateAppointmentInput } from "@/lib/validations/appointment.schema";

const bookingPatientSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string(),
});

const bookingTreatmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** Rupees, as the API sends them: "2500.00" */
  price: z.string(),
});

export type BookingPatient = z.infer<typeof bookingPatientSchema>;
export type BookingTreatment = z.infer<typeof bookingTreatmentSchema>;

export const bookingFormSchema = z
  .object({
    patient: bookingPatientSchema
      .nullable()
      .refine((patient): boolean => patient !== null, "Choose a patient"),
    date: z.string(),
    /** HH:mm, or what was typed if it can't be read as a time. */
    time: z.string(),
    isWalkIn: z.boolean(),
    isOnline: z.boolean(),
    additionalNotes: z.string().trim(),
    treatments: z.array(bookingTreatmentSchema),
  })
  // Checked here so that every problem shows at once, even without a patient
  .check((context) => {
    const { date, time, isWalkIn } = context.value;
    const now = { day: todayInIndia(), time: timeInIndia() };

    const problem = (path: "date" | "time", message: string) =>
      context.issues.push({
        code: "custom",
        input: context.value[path],
        path: [path],
        message,
      });

    if (!date) problem("date", "Choose a date");
    else if (date < now.day) problem("date", "Choose today or a later date");

    if (!time) problem("time", "Choose a time");
    else if (!isTime(time)) problem("time", "Enter a time like 5:30 PM");
    else if (isPastTime({ date, time, isWalkIn }, now)) {
      problem("time", "This time has already passed");
    }
  });

export type BookingFormValues = z.infer<typeof bookingFormSchema>;

export const emptyBooking = (
  date: string,
  patient: BookingPatient | null = null
): BookingFormValues => ({
  patient,
  date,
  time: "",
  isWalkIn: false,
  isOnline: false,
  additionalNotes: "",
  treatments: [],
});

export function toAppointmentInput(
  values: BookingFormValues,
  patient: BookingPatient
): CreateAppointmentInput {
  return {
    patientId: patient.id,
    treatmentIds: values.treatments.map(({ id }) => id),
    appointmentDate: values.date,
    appointmentTime: values.time,
    additionalNotes: values.additionalNotes || null,
    isWalkIn: values.isWalkIn,
    isOnline: values.isOnline,
  };
}

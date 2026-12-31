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
  price: z.string().nullable(),
});

export type BookingPatient = z.infer<typeof bookingPatientSchema>;
export type BookingTreatment = z.infer<typeof bookingTreatmentSchema>;

/** What is wrong with a date and time that were chosen for an appointment. */
export function dateTimeProblems(chosen: {
  date: string;
  /** HH:mm, or what was typed if it can't be read as a time. */
  time: string;
  isWalkIn: boolean;
}) {
  const { date, time } = chosen;
  const now = { day: todayInIndia(), time: timeInIndia() };
  const problems: { path: "date" | "time"; message: string }[] = [];

  if (!date) problems.push({ path: "date", message: "Choose a date" });
  else if (date < now.day) {
    problems.push({ path: "date", message: "Choose today or a later date" });
  }

  if (!time) problems.push({ path: "time", message: "Choose a time" });
  else if (!isTime(time)) {
    problems.push({ path: "time", message: "Enter a time like 5:30 PM" });
  } else if (isPastTime(chosen, now)) {
    problems.push({ path: "time", message: "This time has already passed" });
  }

  return problems;
}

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
    for (const { path, message } of dateTimeProblems(context.value)) {
      context.issues.push({
        code: "custom",
        input: context.value[path],
        path: [path],
        message,
      });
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

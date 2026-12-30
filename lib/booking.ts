import type { Appointment } from "@/lib/appointments";
import { ApiError } from "@/lib/patients";
import { fromMinutes, toMinutes } from "@/lib/times";

/** A moment at the clinic. */
export interface ClinicTime {
  /** YYYY-MM-DD */
  day: string;
  /** HH:mm */
  time: string;
}

/**
 * The appointment that already has this time, if any. Only booked and arrived
 * patients hold a time, which is also the rule in the database.
 */
export function findClash(
  appointments: Appointment[],
  date: string,
  time: string
) {
  return appointments.find(
    (appointment) =>
      appointment.appointmentDate === date &&
      appointment.appointmentTime.slice(0, 5) === time &&
      (appointment.status === "SCHEDULED" || appointment.status === "ARRIVED")
  );
}

/** Whether a time can't be booked because it has passed. Walk-ins can. */
export function isPastTime(
  { date, time, isWalkIn }: { date: string; time: string; isWalkIn: boolean },
  now: ClinicTime
) {
  return !isWalkIn && date === now.day && time <= now.time;
}

/** Where the time wheel starts: the next five minutes today, or 10:00 AM. */
export function suggestedTime(date: string, now: ClinicTime) {
  if (date !== now.day) return "10:00";

  const next = Math.ceil((toMinutes(now.time) + 1) / 5) * 5;
  return fromMinutes(Math.min(next, 23 * 60 + 59));
}

export interface BookingProblem {
  /** The field to show the message under. Missing for the whole form. */
  field?: "patient" | "time";
  message: string;
}

/** What to tell the user when the API refuses a booking. */
export function explainBookingError(
  error: unknown,
  booking: { isWalkIn: boolean; treatments: unknown[] }
): BookingProblem {
  const status = error instanceof ApiError ? error.status : 0;
  const reason = error instanceof ApiError ? error.message : "";

  if (status === 409) {
    return {
      field: "time",
      message: "This time is already booked. Choose another time",
    };
  }
  if (status === 404) {
    return {
      field: "patient",
      message: "This patient is no longer available. Choose another patient",
    };
  }
  if (status === 400 && reason.includes("in the future")) {
    return {
      field: "time",
      message: booking.isWalkIn
        ? "Walk-ins can’t be saved at a past time yet. Choose a later time"
        : "This time has already passed",
    };
  }
  if (status === 400 && booking.treatments.length === 0) {
    return {
      message: "Bookings can’t be saved without a treatment yet. Add at least one.",
    };
  }
  if (status === 400 && reason.includes("treatments")) {
    return {
      message:
        "One of these treatments is no longer offered. Remove it and try again.",
    };
  }

  return { message: "The appointment wasn’t booked. Please try again." };
}

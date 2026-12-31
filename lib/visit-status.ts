import {
  type Appointment,
  type AppointmentStatus,
  statusLabels,
} from "@/lib/appointments";
import { dayOfMonth, shortMonth } from "@/lib/days";
import { ApiError } from "@/lib/patients";
import { formatTime } from "@/lib/times";

/** The button that moves a visit forward. Missing when there is no next step. */
export const nextStep: Partial<
  Record<AppointmentStatus, { label: string; status: AppointmentStatus }>
> = {
  SCHEDULED: { label: "Mark as arrived", status: "ARRIVED" },
  ARRIVED: { label: "Complete visit", status: "COMPLETED" },
};

/** Where "Move back" leads. Missing when there is nothing to go back to. */
export const previousStatus: Partial<
  Record<AppointmentStatus, AppointmentStatus>
> = {
  ARRIVED: "SCHEDULED",
  COMPLETED: "ARRIVED",
  NO_SHOW: "SCHEDULED",
  CANCELLED: "SCHEDULED",
};

/** Whether the visit is still ahead or going on, so it can be changed. */
export const isOpen = (status: AppointmentStatus) =>
  status === "SCHEDULED" || status === "ARRIVED";

/** The message after a status has changed. */
export function describeChange(
  name: string,
  from: AppointmentStatus,
  to: AppointmentStatus
) {
  if (previousStatus[from] === to) return `Moved back to ${statusLabels[to]}`;
  if (to === "ARRIVED") return `${name} marked as arrived`;
  if (to === "COMPLETED") return "Visit completed";
  if (to === "NO_SHOW") return "Marked as did not come";
  return "Appointment cancelled";
}

/** What to tell the user when the API refuses a new status. */
export function explainStatusError(
  error: unknown,
  appointment: Pick<
    Appointment,
    "status" | "appointmentDate" | "appointmentTime"
  >,
  to: AppointmentStatus
) {
  const { status: from, appointmentDate, appointmentTime } = appointment;

  if (error instanceof ApiError && error.status === 409) {
    if (error.message.includes("time has not been reached")) {
      const time = formatTime(appointmentTime.slice(0, 5));
      const day = `${dayOfMonth(appointmentDate)} ${shortMonth(appointmentDate)}`;

      return to === "COMPLETED"
        ? `This visit can be completed from ${time}, ${day}`
        : `This can be marked from ${time}, ${day}`;
    }
    if (previousStatus[from] === to) return "Moving back can’t be saved yet";
    if (from === "ARRIVED" && to === "NO_SHOW") {
      return "This can’t be saved yet for a patient who has arrived";
    }
  }

  return "The status wasn’t changed. Please try again.";
}

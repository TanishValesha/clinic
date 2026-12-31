export type AppointmentStatus =
  | "SCHEDULED"
  | "ARRIVED"
  | "COMPLETED"
  | "NO_SHOW"
  | "CANCELLED";

const allowedTransitions: Record<
  AppointmentStatus,
  AppointmentStatus[]
> = {
  SCHEDULED: [
    "ARRIVED",
    "NO_SHOW",
    "CANCELLED",
  ],
  ARRIVED: [
    "COMPLETED",
    "CANCELLED",
  ],
  COMPLETED: [],
  NO_SHOW: [],
  CANCELLED: [],
};

/** The API's rule, also used to show only the changes that are possible. */
export const canChangeStatus = (
  currentStatus: AppointmentStatus,
  newStatus: AppointmentStatus
) => allowedTransitions[currentStatus].includes(newStatus);

export function assertValidStatusTransition(
  currentStatus: AppointmentStatus,
  newStatus: AppointmentStatus
) {
  if (!canChangeStatus(currentStatus, newStatus)) {
    throw new Error("INVALID_STATUS_TRANSITION");
  }
}
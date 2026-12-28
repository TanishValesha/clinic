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

export function assertValidStatusTransition(
  currentStatus: AppointmentStatus,
  newStatus: AppointmentStatus
) {
  if (
    !allowedTransitions[currentStatus].includes(newStatus)
  ) {
    throw new Error("INVALID_STATUS_TRANSITION");
  }
}
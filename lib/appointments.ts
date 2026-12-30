import { ApiError } from "@/lib/patients";
import type { CreateAppointmentInput } from "@/lib/validations/appointment.schema";

export type AppointmentStatus =
  | "SCHEDULED"
  | "ARRIVED"
  | "COMPLETED"
  | "NO_SHOW"
  | "CANCELLED";

export interface Appointment {
  id: string;
  patientId: string;
  /** YYYY-MM-DD */
  appointmentDate: string;
  /** HH:mm:ss */
  appointmentTime: string;
  status: AppointmentStatus;
  additionalNotes: string | null;
  isWalkIn: boolean;
  isOnline: boolean;
  patient: { id: string; name: string; phone: string };
  treatments: { id: string; name: string; price: string | null }[];
}

export const isCancelled = (appointment: Appointment) =>
  appointment.status === "CANCELLED";

/** The most the API returns at once. */
const PAGE_SIZE = 100;

async function requestPage(
  startDate: string,
  endDate: string,
  page: number,
  signal: AbortSignal
): Promise<{ rows: Appointment[]; totalPages: number }> {
  const params = new URLSearchParams({
    startDate,
    endDate,
    page: String(page),
    limit: String(PAGE_SIZE),
    order: "asc",
  });

  const response = await fetch(`/api/appointment?${params}`, { signal });
  if (!response.ok) {
    throw new ApiError("Failed to load appointments", response.status);
  }

  const body = await response.json();
  return { rows: body.data, totalPages: body.pagination.totalPages };
}

/** Every appointment from one day to another, both included, in time order. */
export async function fetchAppointments(
  startDate: string,
  endDate: string,
  signal: AbortSignal
) {
  const first = await requestPage(startDate, endDate, 1, signal);

  const others = await Promise.all(
    Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, index) =>
      requestPage(startDate, endDate, index + 2, signal)
    )
  );

  return [first, ...others].flatMap((page) => page.rows);
}

export async function createAppointment(input: CreateAppointmentInput) {
  const response = await fetch("/api/appointment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(body?.message ?? "Request failed", response.status);
  }
}

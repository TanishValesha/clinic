import { ApiError } from "@/lib/patients";
import type {
  CreateAppointmentInput,
  UpdateAppointmentDetailsInput,
} from "@/lib/validations/appointment.schema";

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

/** One appointment on its own, which the API sends without `patientId`. */
export type AppointmentDetails = Omit<Appointment, "patientId"> & {
  /** How the visit went, once it is completed. */
  completionRemark: string | null;
  /** When it was last changed. */
  updatedAt: string;
};

export const statusLabels: Record<AppointmentStatus, string> = {
  SCHEDULED: "Booked",
  ARRIVED: "Arrived",
  COMPLETED: "Completed",
  NO_SHOW: "Did not come",
  CANCELLED: "Cancelled",
};

export const isCancelled = (appointment: Appointment) =>
  appointment.status === "CANCELLED";

/** The most the API returns at once. */
const PAGE_SIZE = 100;

async function requestPage(
  filters: Record<string, string>,
  page: number,
  signal: AbortSignal
): Promise<{ rows: Appointment[]; totalPages: number }> {
  const params = new URLSearchParams({
    ...filters,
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

/** Every appointment that matches, in time order. */
async function requestAll(
  filters: Record<string, string>,
  signal: AbortSignal
) {
  const first = await requestPage(filters, 1, signal);

  const others = await Promise.all(
    Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, index) =>
      requestPage(filters, index + 2, signal)
    )
  );

  return [first, ...others].flatMap((page) => page.rows);
}

/**
 * Every appointment from one day to another, both included, in time order.
 * Without an end it includes everything still to come.
 */
export const fetchAppointments = (
  startDate: string,
  endDate: string | null,
  signal: AbortSignal
) => requestAll({ startDate, ...(endDate && { endDate }) }, signal);

/** Everything a patient ever had booked, in time order. */
export const fetchPatientAppointments = (
  patientId: string,
  signal: AbortSignal
) => requestAll({ patientId }, signal);

async function send(method: "POST" | "PATCH", path: string, body: object) {
  const response = await fetch(`/api/appointment${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    // Lets a change finish saving while the page is being closed
    keepalive: true,
  });

  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    throw new ApiError(problem?.message ?? "Request failed", response.status);
  }
}

let lastChange: Promise<unknown> = Promise.resolve();

/**
 * Changes are sent one after another. Notes typed just before completing a
 * visit are saved first, because the API refuses them afterwards.
 */
function change(path: string, body: object) {
  const next = lastChange.then(() => send("PATCH", path, body));
  lastChange = next.catch(() => {});

  return next;
}

export const createAppointment = (input: CreateAppointmentInput) =>
  send("POST", "", input);

export async function fetchAppointment(
  id: string,
  signal?: AbortSignal
): Promise<AppointmentDetails> {
  const response = await fetch(`/api/appointment/${encodeURIComponent(id)}`, {
    signal,
  });
  if (!response.ok) {
    throw new ApiError("Failed to load the appointment", response.status);
  }

  return (await response.json()).data;
}

/** A patient's completed visits before an appointment, newest first. */
export async function fetchPastVisits(
  { patient, appointmentDate, appointmentTime }: AppointmentDetails,
  signal: AbortSignal
): Promise<Appointment[]> {
  const params = new URLSearchParams({
    patientId: patient.id,
    status: "COMPLETED",
    endDate: appointmentDate,
    order: "desc",
    limit: String(PAGE_SIZE),
  });

  const response = await fetch(`/api/appointment?${params}`, { signal });
  if (!response.ok) {
    throw new ApiError("Failed to load past visits", response.status);
  }

  const visits: Appointment[] = (await response.json()).data;
  return visits.filter(
    (visit) =>
      visit.appointmentDate < appointmentDate ||
      visit.appointmentTime < appointmentTime
  );
}

export const changeStatus = (
  id: string,
  status: AppointmentStatus,
  completionRemark: string | null = null
) =>
  change(`/${id}/status`, {
    status,
    ...(status === "COMPLETED" && { completionRemark }),
    // The API needs a reason, but the design doesn't ask for one
    ...(status === "CANCELLED" && {
      cancellationReason: "Cancelled by the clinic",
    }),
  });

export const reschedule = (id: string, date: string, time: string) =>
  change(`/${id}`, { appointmentDate: date, appointmentTime: time });

export const saveRemark = (id: string, remark: string | null) =>
  change(`/${id}/remark`, { remark });

export const saveDetails = (id: string, details: UpdateAppointmentDetailsInput) =>
  change(`/${id}/details`, details);

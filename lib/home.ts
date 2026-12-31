import {
  type Appointment,
  fetchAppointment,
  isCancelled,
} from "@/lib/appointments";
import { addDays, startOfWeek } from "@/lib/days";
import { fetchPatient, type PatientRecord } from "@/lib/patients";
import { timeInIndia, toMinutes } from "@/lib/times";
import { readMedicalHistory } from "@/lib/validations/patient-form.schema";

/** How far back missed and cancelled appointments are followed up. */
export const FOLLOW_UP_DAYS = 30;

/** From this many minutes a patient has waited too long. */
export const LONG_WAIT = 30;

export function greeting(time: string) {
  if (time < "12:00") return "Good morning";
  if (time < "17:00") return "Good afternoon";
  return "Good evening";
}

export const treatmentNames = ({ treatments }: Appointment) =>
  treatments.map(({ name }) => name).join(", ") || "No treatment added";

const isMissed = ({ status }: Appointment) =>
  status === "NO_SHOW" || status === "CANCELLED";

const moment = ({ appointmentDate, appointmentTime }: Appointment) =>
  `${appointmentDate}T${appointmentTime}`;

/**
 * The last missed or cancelled appointment of each patient who hasn't booked
 * again, newest first.
 */
export function findFollowUps(appointments: Appointment[], today: string) {
  const missed = new Map<string, Appointment>();
  /** The last time each patient came or was booked for. */
  const booked = new Map<string, string>();
  const isBookedAgain = new Set<string>();

  for (const appointment of appointments) {
    const { patientId, status, appointmentDate } = appointment;
    const time = moment(appointment);

    if (isMissed(appointment)) {
      const last = missed.get(patientId);
      if (!last || moment(last) < time) missed.set(patientId, appointment);
      continue;
    }
    if (time > (booked.get(patientId) ?? "")) booked.set(patientId, time);
    if (status !== "COMPLETED" && appointmentDate >= today) {
      isBookedAgain.add(patientId);
    }
  }

  return [...missed.values()]
    .filter(
      (appointment) =>
        !isBookedAgain.has(appointment.patientId) &&
        (booked.get(appointment.patientId) ?? "") < moment(appointment)
    )
    .sort((a, b) => moment(b).localeCompare(moment(a)));
}

/** What happened in the week of a day, Monday to Sunday. */
export function summariseWeek(
  appointments: Appointment[],
  today: string,
  /** Null when it isn't known who is new. */
  newPatientIds: string[] | null
) {
  const active = appointments.filter((item) => !isCancelled(item));
  const monday = startOfWeek(today);

  const days = Array.from({ length: 7 }, (_, index) => {
    const day = addDays(monday, index);
    return {
      day,
      count: active.filter((item) => item.appointmentDate === day).length,
    };
  });

  const patientIds = new Set(active.map(({ patientId }) => patientId));

  const treatments = new Map<string, { name: string; count: number }>();
  for (const { id, name } of active.flatMap((item) => item.treatments)) {
    treatments.set(id, { name, count: (treatments.get(id)?.count ?? 0) + 1 });
  }

  return {
    total: active.length,
    days,
    patients: patientIds.size,
    newPatients: newPatientIds
      ? newPatientIds.filter((id) => patientIds.has(id)).length
      : null,
    topTreatments: [...treatments.values()]
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 5),
  };
}

/** "Penicillin allergy, asthma", or null when nothing is recorded. */
export function describeHealth(patient: PatientRecord) {
  const { conditions, notes } = readMedicalHistory(patient);
  const allergies = patient.allergies?.trim();
  const medicines = patient.currentMeds?.trim();
  const parts: string[] = [];

  if (allergies) {
    const isSentence = /allerg|^(no|none|nil)\b/i.test(allergies);
    parts.push(isSentence ? allergies : `${allergies} allergy`);
  }
  // "Asthma" becomes "asthma", but "PCOS" stays
  parts.push(
    ...conditions.map((name) => name.replace(/^[A-Z](?=[a-z])/, (letter) => letter.toLowerCase()))
  );
  if (parts.length === 0 && medicines) parts.push(`takes ${medicines}`);
  if (notes) parts.push("see medical notes");

  const text = parts.join(", ");
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : null;
}

/** What is loaded separately for a patient who is waiting. */
export interface Arrival {
  /** HH:mm, or null if it couldn't be loaded. */
  arrivedAt: string | null;
  health: string | null;
  healthFailed: boolean;
}

export type Arrivals = Record<string, Arrival>;

export async function fetchArrivals(
  waiting: Appointment[],
  signal: AbortSignal
): Promise<Arrivals> {
  const arrivals = await Promise.all(
    waiting.map(async ({ id, patientId }) => {
      const [details, patient] = await Promise.all([
        fetchAppointment(id, signal).catch(() => null),
        fetchPatient(patientId, signal).catch(() => null),
      ]);

      return [
        id,
        {
          // The API doesn't store the arrival, but it is normally the last
          // change. Editing the visit while the patient waits restarts it
          arrivedAt: details && timeInIndia(new Date(details.updatedAt)),
          health: patient && describeHealth(patient),
          healthFailed: !patient,
        },
      ] as const;
    })
  );

  return Object.fromEntries(arrivals);
}

/** Minutes since a patient arrived, or null if that isn't known. */
export function minutesWaited(arrival: Arrival | undefined, now: string) {
  if (!arrival?.arrivedAt) return null;
  return Math.max(0, toMinutes(now) - toMinutes(arrival.arrivedAt));
}

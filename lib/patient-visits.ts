import type { Appointment } from "@/lib/appointments";
import {
  addDays,
  dayOfMonth,
  daysBetween,
  longMonth,
  monthAndYear,
  shortMonth,
} from "@/lib/days";
import { isOpen } from "@/lib/visit-status";

export const treatmentNames = ({
  treatments,
}: Pick<Appointment, "treatments">) =>
  treatments.map(({ name }) => name).join(", ") || "No treatment added";

/** Whether an appointment is still to come, or going on today. */
export const isUpcoming = (
  { status, appointmentDate }: Appointment,
  today: string
) => isOpen(status) && appointmentDate >= today;

/** What the profile needs from a patient's appointments, oldest first. */
export function summariseVisits(appointments: Appointment[], today: string) {
  return {
    /** The last one that was completed or missed. */
    latest:
      appointments.findLast(
        ({ status }) => status === "COMPLETED" || status === "NO_SHOW"
      ) ?? null,
    completed: appointments.filter(({ status }) => status === "COMPLETED"),
    next:
      appointments.find((appointment) => isUpcoming(appointment, today)) ??
      null,
  };
}

/**
 * The average number of days between visits, given their dates in order. Null
 * with fewer than three, or when they are too close together to say anything.
 */
export function usualGap(days: string[]) {
  if (days.length < 3) return null;

  const gap = daysBetween(days[0], days[days.length - 1]) / (days.length - 1);
  return Math.round(gap / 7) > 0 ? gap : null;
}

/** "Usually comes every 6 weeks", or null when there is no usual gap. */
export function describeGap(days: string[]) {
  const gap = usualGap(days);
  if (gap === null) return null;

  const weeks = Math.round(gap / 7);
  return `Usually comes every ${weeks === 1 ? "week" : `${weeks} weeks`}`;
}

/**
 * When the next visit is due, going by the usual gap. It is at least a week
 * from today, also when the patient is overdue.
 */
export function suggestedDate(days: string[], today: string) {
  const gap = usualGap(days);
  if (gap === null) return null;

  const due = addDays(days[days.length - 1], Math.round(gap));
  const earliest = addDays(today, 7);
  return due > earliest ? due : earliest;
}

/** "Today", "Tomorrow" or "In 2 days". */
export function countdown(day: string, today: string) {
  const days = daysBetween(today, day);

  if (days <= 0) return "Today";
  return days === 1 ? "Tomorrow" : `In ${days} days`;
}

/** "9 visits since February", from the dates of the completed visits. */
export function visitsTitle(days: string[], today: string) {
  if (days.length === 0) return "No visits yet";
  if (days.length === 1) return "1 visit";

  const first = days[0];
  const isThisYear = first.slice(0, 4) === today.slice(0, 4);
  return `${days.length} visits since ${isThisYear ? longMonth(first) : monthAndYear(first)}`;
}

const yearIfOther = (day: string, today: string) =>
  day.slice(0, 4) === today.slice(0, 4) ? "" : ` ${day.slice(0, 4)}`;

/** "25 July", with the year for a visit in another year. */
export const visitDate = (day: string, today: string) =>
  day === today
    ? "Today"
    : `${dayOfMonth(day)} ${longMonth(day)}${yearIfOther(day, today)}`;

/** "25 Jul", with the year for a visit in another year. */
export const shortVisitDate = (day: string, today: string) =>
  day === today
    ? "Today"
    : `${dayOfMonth(day)} ${shortMonth(day)}${yearIfOther(day, today)}`;

/** Whether the date alone isn't enough to tell an appointment from others. */
export const sharesDay = (
  { id, appointmentDate }: Appointment,
  appointments: Appointment[]
) =>
  appointments.some(
    (other) => other.id !== id && other.appointmentDate === appointmentDate
  );

/** How often each treatment was done, most often first. */
export function countTreatments(visits: Appointment[]) {
  const counts = new Map<string, number>();
  for (const { name } of visits.flatMap(({ treatments }) => treatments)) {
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }

  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

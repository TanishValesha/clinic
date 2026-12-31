/*
 * Made-up data for the Home page, shown with a notice when the clinic's data
 * can't be loaded. Remove this file before the app is used with real patients.
 */

import type { Appointment, AppointmentStatus } from "@/lib/appointments";
import { addDays, startOfWeek } from "@/lib/days";
import type { Arrivals } from "@/lib/home";
import { fromMinutes, toMinutes } from "@/lib/times";

const names = [
  "Megha Shukla",
  "Swati Iyer",
  "Abhishek Iyer",
  "Preeti Rao",
  "Ritu Dewangan",
  "Vikas Iyer",
  "Neha Soni",
  "Tanvi Pandey",
  "Pallavi Gupta",
  "Kavita Joshi",
  "Rohit Verma",
];

const treatments = [
  "Acne Treatment Session",
  "Laser Hair Reduction",
  "Chemical Peel",
  "Dermatology Consultation",
  "Melasma Treatment",
  "Hair Loss Consultation",
];

function sample(
  id: string,
  day: string,
  time: string,
  name: string,
  treatment: string,
  status: AppointmentStatus
): Appointment {
  return {
    id,
    patientId: name,
    appointmentDate: day,
    appointmentTime: `${time}:00`,
    status,
    additionalNotes: null,
    isWalkIn: false,
    isOnline: false,
    patient: { id: name, name, phone: "" },
    treatments: [{ id: treatment, name: treatment, price: null }],
  };
}

const todaysTimes: [time: string, treatment: string][] = [
  ["15:00", "Hair Loss Consultation"],
  ["15:45", "Acne Treatment Session"],
  ["16:25", "Hair Loss Consultation"],
  ["17:00", "Laser Hair Reduction"],
  ["17:40", "Melasma Treatment"],
  ["18:20", "Chemical Peel"],
  ["18:40", "Dermatology Consultation"],
  ["19:00", "Acne Treatment Session"],
  ["19:20", "Hair Loss Consultation"],
  ["19:40", "Dermatology Consultation"],
  ["20:00", "Chemical Peel"],
];

function todaysStatus(index: number): AppointmentStatus {
  if (index < 5) return "COMPLETED";
  return index < 7 ? "ARRIVED" : "SCHEDULED";
}

/** Appointments from Monday to Sunday, with a busy day today. */
export function sampleWeek(today: string): Appointment[] {
  const monday = startOfWeek(today);
  const counts = [9, 11, 8, 6, 5, 7, 0];

  return counts.flatMap((count, dayIndex) => {
    const day = addDays(monday, dayIndex);

    if (day === today) {
      return todaysTimes.map(([time, treatment], index) =>
        sample(`today-${index}`, day, time, names[index], treatment, todaysStatus(index))
      );
    }
    return Array.from({ length: count }, (_, index) =>
      sample(
        `${day}-${index}`,
        day,
        fromMinutes(15 * 60 + index * 25),
        `Patient ${dayIndex}-${index}`,
        treatments[(index * index + dayIndex) % treatments.length],
        day < today ? "COMPLETED" : "SCHEDULED"
      )
    );
  });
}

export const sampleFollowUps = (today: string): Appointment[] => [
  sample("follow-1", addDays(today, -3), "16:00", "Arjun Mehra", "Laser Hair Reduction", "NO_SHOW"),
  sample("follow-2", addDays(today, -5), "17:00", "Sunita Patil", "Chemical Peel", "CANCELLED"),
  sample("follow-3", addDays(today, -7), "18:00", "Farhan Ali", "Acne Treatment Session", "NO_SHOW"),
];

export const sampleNewPatients = names.slice(0, 8);

/** The share of new patients, for when only that number is missing. */
export const SAMPLE_NEW_SHARE = 8 / 46;

export function sampleArrivals(now: string): Arrivals {
  const minutesAgo = (minutes: number) =>
    fromMinutes(Math.max(0, toMinutes(now) - minutes));

  return {
    "today-5": {
      arrivedAt: minutesAgo(33),
      health: "Penicillin allergy, asthma",
      healthFailed: false,
    },
    "today-6": { arrivedAt: minutesAgo(8), health: null, healthFailed: false },
  };
}

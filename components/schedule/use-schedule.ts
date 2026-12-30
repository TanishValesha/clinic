import { useEffect, useState } from "react";

import { type Appointment, fetchAppointments } from "@/lib/appointments";
import { addDays } from "@/lib/days";

/** Days loaded on each side: all the dial shows, and one week's jump. */
const DAYS_AROUND = 7;

type Days = Record<string, Appointment[]>;

/**
 * Appointments for a day and the days around it. Days already loaded are shown
 * at once and refreshed in the background.
 */
export function useSchedule(day: string | null) {
  const [reloads, setReloads] = useState(0);
  const [days, setDays] = useState<Days>({});
  const [failedRequest, setFailedRequest] = useState<string | null>(null);

  const request = `${day}|${reloads}`;

  useEffect(() => {
    if (!day) return;

    const controller = new AbortController();
    const start = addDays(day, -DAYS_AROUND);

    fetchAppointments(
      start,
      addDays(day, DAYS_AROUND),
      controller.signal
    ).then(
      (appointments) => {
        if (controller.signal.aborted) return;

        const loaded: Days = {};
        for (let i = 0; i <= DAYS_AROUND * 2; i++) {
          loaded[addDays(start, i)] = [];
        }
        for (const appointment of appointments) {
          loaded[appointment.appointmentDate]?.push(appointment);
        }

        setDays((current) => ({ ...current, ...loaded }));
        setFailedRequest(null);
      },
      () => {
        if (!controller.signal.aborted) setFailedRequest(request);
      }
    );

    return () => controller.abort();
  }, [day, request]);

  return {
    /** Undefined for days that haven't loaded. */
    days: days as Partial<Days>,
    failed: failedRequest === request,
    reload: () => setReloads((count) => count + 1),
  };
}

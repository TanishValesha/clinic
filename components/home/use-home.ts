import { useLoad } from "@/hooks/use-load";
import { type Appointment, fetchAppointments } from "@/lib/appointments";
import { addDays, startOfWeek } from "@/lib/days";
import {
  fetchArrivals,
  findFollowUps,
  FOLLOW_UP_DAYS,
  summariseWeek,
} from "@/lib/home";
import { fetchPatientsAddedSince } from "@/lib/patients";

/**
 * Everything on the Home page. The day is null on the server, where nothing is
 * loaded.
 */
export function useHome(today: string | null) {
  const monday = today && startOfWeek(today);

  // The week loads on its own, because the page can't do without it
  const week = useLoad(monday, (signal) =>
    fetchAppointments(monday!, addDays(monday!, 6), signal)
  );
  const recent = useLoad(today, (signal) =>
    fetchAppointments(addDays(today!, -FOLLOW_UP_DAYS), null, signal)
  );
  const added = useLoad(monday, (signal) =>
    fetchPatientsAddedSince(monday!, signal)
  );

  const appointments = week.data;
  const todays = appointments?.filter(
    ({ appointmentDate }) => appointmentDate === today
  );
  const waiting = todays?.filter(({ status }) => status === "ARRIVED") ?? [];

  const arrivals = useLoad(
    waiting.length === 0 ? null : waiting.map(({ id }) => id).join(),
    (signal) => fetchArrivals(waiting, signal)
  );

  const summary =
    today && appointments && summariseWeek(appointments, today, added.data);
  const followUps = today && recent.data && findFollowUps(recent.data, today);

  function reload() {
    week.retry();
    recent.retry();
    added.retry();
  }

  return {
    /** The appointments couldn't be loaded, so there is nothing to show. */
    failed: Boolean(week.error),
    /** Null until the appointments have loaded. */
    todays: todays ?? null,
    waiting,
    arrivals: arrivals.latest,
    week: summary || null,
    newPatientsFailed: Boolean(added.error),
    followUps: followUps || null,
    followUpsFailed: Boolean(recent.error),
    reload,
    change: (id: string, change: Partial<Appointment>) =>
      week.update((items) =>
        items.map((item) => (item.id === id ? { ...item, ...change } : item))
      ),
  };
}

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
import {
  SAMPLE_NEW_SHARE,
  sampleArrivals,
  sampleFollowUps,
  sampleNewPatients,
  sampleWeek,
} from "@/lib/sample-home";

/**
 * Everything on the Home page, or sample data when it can't be loaded. The day
 * and time are null on the server, where nothing is loaded.
 */
export function useHome(today: string | null, now: string | null) {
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

  const isSample = Boolean(today && week.error);
  const appointments = today && isSample ? sampleWeek(today) : week.data;
  const todays = appointments?.filter(
    ({ appointmentDate }) => appointmentDate === today
  );
  const waiting = todays?.filter(({ status }) => status === "ARRIVED") ?? [];

  const arrivals = useLoad(
    isSample || waiting.length === 0
      ? null
      : waiting.map(({ id }) => id).join(),
    (signal) => fetchArrivals(waiting, signal)
  );

  const summary =
    today &&
    appointments &&
    summariseWeek(
      appointments,
      today,
      isSample ? sampleNewPatients : added.data
    );
  const hasSampleShare = !isSample && Boolean(added.error);
  const recentAppointments =
    today && isSample ? sampleFollowUps(today) : recent.data;
  const followUps =
    today && recentAppointments && findFollowUps(recentAppointments, today);

  function reload() {
    week.retry();
    recent.retry();
    added.retry();
  }

  return {
    /** Everything is made up, because the clinic's data couldn't be loaded. */
    isSample,
    /** Null until the appointments have loaded. */
    todays: todays ?? null,
    waiting,
    arrivals: isSample && now ? sampleArrivals(now) : arrivals.latest,
    week: summary || null,
    /** Null until it is known who is new. */
    newPatients:
      summary && hasSampleShare
        ? Math.round(summary.patients * SAMPLE_NEW_SHARE)
        : (summary || null)?.newPatients ?? null,
    /** Only the number of new patients is made up. */
    hasSampleShare,
    followUps: followUps || null,
    followUpsFailed: !isSample && Boolean(recent.error),
    reload,
    change: (id: string, change: Partial<Appointment>) =>
      week.update((items) =>
        items.map((item) => (item.id === id ? { ...item, ...change } : item))
      ),
  };
}

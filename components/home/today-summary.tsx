import Link from "next/link";

import {
  type Appointment,
  type AppointmentStatus,
  isCancelled,
} from "@/lib/appointments";
import { clockTime } from "@/lib/days";
import { cn } from "@/lib/utils";

const upcoming =
  "bg-stripes text-timeline-missed-foreground inset-ring inset-ring-timeline-upcoming-border";

const looks: Record<AppointmentStatus, { label: string; style: string }> = {
  COMPLETED: {
    label: "Completed",
    style: "bg-timeline-completed text-timeline-completed-foreground",
  },
  ARRIVED: {
    label: "Waiting now",
    style: "bg-timeline-waiting text-timeline-waiting-foreground",
  },
  SCHEDULED: { label: "Coming up", style: upcoming },
  NO_SHOW: {
    label: "Did not come",
    style: "bg-timeline-missed text-timeline-missed-foreground",
  },
  // Left out of the timeline
  CANCELLED: { label: "Cancelled", style: "" },
};

/** The statuses that are counted, and the list each number jumps to. */
const counted: { status: AppointmentStatus; listId?: string }[] = [
  { status: "COMPLETED" },
  { status: "ARRIVED", listId: "waiting-now" },
  { status: "SCHEDULED", listId: "coming-up" },
  { status: "NO_SHOW" },
];

function scrollToList(id: string) {
  const isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: isCalm ? "auto" : "smooth" });
}

const numberStyle =
  "flex min-w-0 items-center gap-2.5 py-2.5 text-left md:flex-col md:items-start md:gap-1 md:py-1 md:pl-6 md:not-first:border-l md:not-first:border-outline-border";

/** Today's appointments as a row of boxes, and how many there are of each. */
export function TodaySummary({
  appointments,
  linkTo,
}: {
  /** Today's appointments, in time order. */
  appointments: Appointment[];
  linkTo: (appointment: Appointment) => string;
}) {
  const timeline = appointments.filter((item) => !isCancelled(item));
  const total = timeline.length;

  return (
    <section
      aria-label="Today"
      className="flex flex-col gap-3 md:gap-[18px]"
    >
      <h2 className="text-lg leading-6 font-medium">
        {total === 0
          ? "No appointments today"
          : `${total} ${total === 1 ? "appointment" : "appointments"} today`}
      </h2>

      {total > 0 && (
        <ul className="grid grid-cols-6 gap-1.5 md:flex md:flex-wrap">
          {timeline.map((appointment) => {
            const { id, status, appointmentTime, patient } = appointment;
            const { clock, period } = clockTime(appointmentTime);
            const label = `${clock} ${period}, ${patient.name}, ${looks[status].label.toLowerCase()}`;

            return (
              <li key={id} className="min-w-0 md:min-w-12 md:flex-1">
                <Link
                  href={linkTo(appointment)}
                  title={label}
                  aria-label={label}
                  className={cn(
                    "flex h-11 items-center justify-center rounded-lg tabular-nums hover:brightness-95 focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-ring/45 md:h-[52px] md:rounded-[12px]",
                    looks[status].style
                  )}
                >
                  {clock}
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <div className="grid grid-cols-2 gap-x-5 gap-y-3 md:-ml-6 md:grid-cols-4 md:gap-0">
        {counted.map(({ status, listId }) => {
          const { label, style } = looks[status];
          const content = (
            <>
              <span className="text-[26px] leading-[30px] font-medium tracking-[-0.02em] tabular-nums md:text-[34px] md:leading-10">
                {timeline.filter((item) => item.status === status).length}
              </span>
              <span className="flex items-center gap-2 text-sm leading-5 md:text-[15px]">
                <span
                  aria-hidden="true"
                  className={cn("size-3 shrink-0 rounded-[4px]", style)}
                />
                {label}
              </span>
            </>
          );

          return listId ? (
            <button
              key={status}
              type="button"
              className={cn(
                numberStyle,
                "hover:text-brand focus-visible:rounded-lg focus-visible:outline-3 focus-visible:outline-ring/45"
              )}
              onClick={() => scrollToList(listId)}
            >
              {content}
            </button>
          ) : (
            <div key={status} className={numberStyle}>
              {content}
            </div>
          );
        })}
      </div>
    </section>
  );
}

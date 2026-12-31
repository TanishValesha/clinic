import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { smallBadgeStyle } from "@/components/profile/visit-panels";
import { StatusBadge } from "@/components/schedule/status-badge";
import { Button } from "@/components/ui/button";
import type { Appointment } from "@/lib/appointments";
import { appointmentFromProfile } from "@/lib/back-links";
import { dayOfMonth, shortMonth } from "@/lib/days";
import { isUpcoming, treatmentNames } from "@/lib/patient-visits";
import { formatRupees } from "@/lib/patients";
import { formatTime } from "@/lib/times";
import { cn } from "@/lib/utils";

/** How many are shown until the rest is asked for. */
const LIMIT = 5;

type Filter = "all" | "upcoming" | "visits" | "missed";

const filters: {
  id: Filter;
  label: string;
  includes: (appointment: Appointment, today: string) => boolean;
}[] = [
  { id: "all", label: "All", includes: () => true },
  { id: "upcoming", label: "Upcoming", includes: isUpcoming },
  {
    id: "visits",
    label: "Visits",
    includes: ({ status }) => status === "COMPLETED",
  },
  {
    id: "missed",
    label: "Missed",
    includes: ({ status }) => status === "NO_SHOW",
  },
];

const wasDropped = ({ status }: Appointment) =>
  status === "CANCELLED" || status === "NO_SHOW";

/** Null when nothing was done, or when a price is missing. */
function totalPrice(appointment: Appointment) {
  const { treatments } = appointment;
  if (wasDropped(appointment)) return null;
  if (treatments.length === 0) return null;
  if (treatments.some(({ price }) => price === null)) return null;

  return treatments.reduce((sum, { price }) => sum + Number(price), 0);
}

function Row({
  appointment,
  today,
}: {
  appointment: Appointment;
  today: string;
}) {
  const { appointmentDate: day, appointmentTime, status } = appointment;
  const isThisYear = day.slice(0, 4) === today.slice(0, 4);
  const tags = [
    appointment.isWalkIn && "Walk-in",
    appointment.isOnline && "Online",
  ].filter((tag) => tag !== false);
  const total = totalPrice(appointment);

  return (
    <li className="border-b border-row-border last:border-b-0">
      <Link
        href={appointmentFromProfile(appointment.id, appointment.patientId)}
        className="flex min-h-[65px] items-center gap-3 py-2 hover:bg-surface-tint/50 focus-visible:rounded-lg focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring/45 md:gap-4"
      >
        <div className="w-[74px] shrink-0 whitespace-nowrap tabular-nums md:w-23">
          <p className="text-[17px] leading-[23px] font-medium">
            {day === today ? "Today" : `${dayOfMonth(day)} ${shortMonth(day)}`}
          </p>
          <p className="text-[13px] leading-[18px] text-muted-foreground">
            {!isThisYear && <span className="block">{day.slice(0, 4)}</span>}
            {formatTime(appointmentTime)}
          </p>
        </div>
        <span
          aria-hidden="true"
          className={cn(
            "w-[3px] shrink-0 self-stretch rounded-full",
            wasDropped(appointment) ? "bg-visit-missed-border" : "bg-chart-4"
          )}
        />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap gap-x-2 gap-y-0.5">
            <span className="min-w-0 text-pretty wrap-anywhere">
              {treatmentNames(appointment)}
            </span>
            {tags.map((tag) => (
              <span
                key={tag}
                className="rounded-sm bg-secondary px-[7px] text-xs leading-5 whitespace-nowrap text-secondary-foreground"
              >
                {tag}
              </span>
            ))}
          </p>
        </div>
        {total !== null && (
          <span className="shrink-0 text-body-soft tabular-nums max-md:hidden">
            {formatRupees(total)}
          </span>
        )}
        <span className="shrink-0 text-right md:w-28">
          <StatusBadge status={status} className={smallBadgeStyle} />
        </span>
        <ChevronRight
          aria-hidden="true"
          className="size-4 text-muted-foreground max-md:hidden"
        />
      </Link>
    </li>
  );
}

/** Every appointment of the patient, newest first. */
export function ProfileAppointments({
  appointments,
  today,
}: {
  /** Oldest first. */
  appointments: Appointment[];
  today: string;
}) {
  const [selected, setSelected] = useState<Filter>("all");
  const [showAll, setShowAll] = useState(false);

  const groups = filters.map(({ id, label, includes }) => ({
    id,
    label,
    rows: appointments
      .filter((appointment) => includes(appointment, today))
      .reverse(),
  }));
  const { rows } = groups.find(({ id }) => id === selected)!;

  return (
    <section aria-label="Appointments" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className="text-lg leading-6 font-medium">Appointments</h2>
        <div
          role="group"
          aria-label="Show"
          className="flex flex-wrap gap-0.5 max-md:-ml-2.5"
        >
          {groups.map(({ id, label, rows: { length } }) => (
            <Button
              key={id}
              variant="ghost"
              aria-pressed={selected === id}
              onClick={() => {
                setSelected(id);
                setShowAll(false);
              }}
              className="h-11 px-2.5 text-body-soft tabular-nums aria-pressed:bg-accent aria-pressed:text-accent-foreground md:h-[38px] md:px-3"
            >
              {label} {length}
            </Button>
          ))}
        </div>
      </div>

      {rows.length > 0 ? (
        <ul>
          {(showAll ? rows : rows.slice(0, LIMIT)).map((appointment) => (
            <Row key={appointment.id} appointment={appointment} today={today} />
          ))}
        </ul>
      ) : (
        <p className="py-[18px] text-muted-foreground">Nothing here yet</p>
      )}

      {rows.length > LIMIT && (
        <Button
          variant="outline"
          size="lg"
          className="self-start px-4"
          aria-expanded={showAll}
          onClick={() => setShowAll(!showAll)}
        >
          {showAll ? "Show fewer" : `Show all ${rows.length}`}
        </Button>
      )}
    </section>
  );
}

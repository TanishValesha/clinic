import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { StatusBadge } from "@/components/schedule/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Appointment } from "@/lib/appointments";
import { appointmentFromProfile } from "@/lib/back-links";
import { dayOfMonth, longDay, longMonth } from "@/lib/days";
import { countdown, treatmentNames, visitDate } from "@/lib/patient-visits";
import { formatTime } from "@/lib/times";
import { cn } from "@/lib/utils";
import { canReschedule } from "@/lib/visit-status";

const panelStyle =
  "flex min-h-[232px] min-w-0 flex-1 flex-col gap-1.5 rounded-[18px] px-[22px] py-5";

export const smallBadgeStyle =
  "shrink-0 rounded-[7px] px-2.5 py-0.5 text-sm leading-5 md:rounded-[7px] md:px-2.5 md:py-0.5";

function titleOf(visit: Appointment, completed: Appointment[]) {
  if (visit.status === "NO_SHOW") return "Missed visit";
  if (visit.status === "CANCELLED") return "Cancelled appointment";
  if (visit.status !== "COMPLETED") return "Booked appointment";

  const index = completed.indexOf(visit);
  return index === completed.length - 1
    ? "Previous visit"
    : `Visit ${index + 1} of ${completed.length}`;
}

/** The selected point of the visit path, with arrows to the ones next to it. */
export function PreviousVisitPanel({
  appointments,
  completed,
  selected,
  today,
  onSelect,
}: {
  /** All that can be selected, oldest first. */
  appointments: Appointment[];
  completed: Appointment[];
  /** Null when none is selected and there are no visits yet. */
  selected: Appointment | null;
  today: string;
  onSelect: (id: string) => void;
}) {
  const index = selected ? appointments.indexOf(selected) : -1;
  const step = (by: -1 | 1) => {
    const target = appointments[index + by];
    if (target) onSelect(target.id);
  };

  return (
    <section
      aria-label="Previous visit"
      className={cn(panelStyle, "bg-surface-tint")}
    >
      <div className="-mt-2.5 -mr-2.5 -mb-1 flex min-h-11 items-center gap-1.5 text-secondary-foreground">
        <h2
          aria-live="polite"
          className="flex-1 text-base leading-6 font-medium"
        >
          {selected ? titleOf(selected, completed) : "Previous visit"}
        </h2>
        {appointments.length > (selected ? 1 : 0) && (
          <div className="flex">
            <Button
              variant="ghost"
              size="icon-lg"
              aria-label="Earlier visit"
              disabled={index <= 0}
              onClick={() => step(-1)}
            >
              <ChevronLeft className="size-[18px]" />
            </Button>
            <Button
              variant="ghost"
              size="icon-lg"
              aria-label="Later visit"
              disabled={index === appointments.length - 1}
              onClick={() => step(1)}
            >
              <ChevronRight className="size-[18px]" />
            </Button>
          </div>
        )}
      </div>

      {selected ? (
        <>
          <p className="text-[28px] leading-9 font-medium">
            {visitDate(selected.appointmentDate, today)}
          </p>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="tabular-nums">
              {formatTime(selected.appointmentTime)}
            </span>
            <StatusBadge status={selected.status} className={smallBadgeStyle} />
          </div>
          <p className="mt-1.5 font-medium wrap-anywhere">
            {treatmentNames(selected)}
          </p>
          <p className="wrap-anywhere whitespace-pre-line text-muted-foreground">
            {selected.additionalNotes?.trim() ||
              (selected.status === "COMPLETED"
                ? "No notes from this visit"
                : "No notes")}
          </p>
        </>
      ) : (
        <>
          <p className="text-[28px] leading-9 font-medium">No visits yet</p>
          <p className="text-muted-foreground">
            The first visit will show here.
          </p>
        </>
      )}
    </section>
  );
}

const onNavyStyle =
  "bg-background font-medium text-primary hover:bg-secondary hover:text-primary focus-visible:outline-background focus-visible:outline-offset-2";

export function NextVisitPanel({
  next,
  suggested,
  today,
  onReschedule,
  onBook,
}: {
  next: Appointment | null;
  /** When the next visit is due, if that is known. */
  suggested: string | null;
  today: string;
  onReschedule: () => void;
  /** Left out for a patient who can't be booked. */
  onBook?: () => void;
}) {
  let action: React.ReactNode;
  if (!next) {
    action = onBook && (
      <Button size="lg" className={onNavyStyle} onClick={onBook}>
        Book next visit
      </Button>
    );
  } else if (canReschedule(next.status)) {
    action = (
      <Button size="lg" className={onNavyStyle} onClick={onReschedule}>
        Reschedule
      </Button>
    );
  } else {
    // The patient has arrived, so the visit can't be moved any more
    action = (
      <Link
        href={appointmentFromProfile(next.id, next.patientId)}
        className={cn(buttonVariants({ size: "lg" }), onNavyStyle)}
      >
        Open appointment
      </Link>
    );
  }

  return (
    <section
      aria-label="Next visit"
      className={cn(
        panelStyle,
        "relative overflow-hidden bg-primary text-primary-foreground max-md:order-first"
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 600 90"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-18 w-full"
      >
        <path
          d="M0 60C90 20 150 20 240 50s170 40 250 5 80-25 110-20v55H0z"
          className="fill-navy-wave-back"
        />
        <path
          d="M0 75c80-25 160-20 250-2s200 15 350-18v35H0z"
          className="fill-navy-wave-front"
        />
      </svg>

      <h2 className="relative text-base leading-6 font-medium text-primary-soft-foreground">
        Next visit
      </h2>
      {next ? (
        <>
          <p className="relative text-4xl leading-[42px] font-medium tracking-[-0.01em]">
            {countdown(next.appointmentDate, today)}
          </p>
          <p className="relative tabular-nums">
            {longDay(next.appointmentDate)}, {formatTime(next.appointmentTime)}
          </p>
          <p className="relative wrap-anywhere text-primary-soft-foreground">
            {treatmentNames(next)}
          </p>
        </>
      ) : (
        <>
          <p className="relative text-[28px] leading-9 font-medium">
            Nothing booked
          </p>
          <p className="relative text-primary-soft-foreground">
            {!onBook
              ? "Archived patients can’t be booked"
              : suggested
                ? `Going by past visits, due around ${dayOfMonth(suggested)} ${longMonth(suggested)}`
                : "Book a visit so it shows here"}
          </p>
        </>
      )}
      <div className="relative mt-auto pt-3.5">{action}</div>
    </section>
  );
}

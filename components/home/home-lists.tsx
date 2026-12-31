import { Phone, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { type Appointment, statusLabels } from "@/lib/appointments";
import { clockTime, dayOfMonth, shortMonth } from "@/lib/days";
import {
  type Arrival,
  type Arrivals,
  LONG_WAIT,
  minutesWaited,
  treatmentNames,
} from "@/lib/home";
import { cn } from "@/lib/utils";

/** Rows of the follow-up list before "Show all". */
const FOLLOW_UPS_SHOWN = 5;

function ListHeading({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="text-lg leading-6 font-medium">{title}</h2>
      {children}
    </div>
  );
}

const EmptyList = ({ children }: { children: React.ReactNode }) => (
  <p className="py-3.5 text-muted-foreground">{children}</p>
);

/** The lists share these columns: a fixed one, the patient, then buttons. */
function Row({
  appointment,
  lead,
  leadNote,
  isLate,
  href,
  className,
  detail,
  children,
}: {
  appointment: Appointment;
  lead: string;
  leadNote: string;
  isLate?: boolean;
  /** Makes the whole row open the appointment. */
  href?: string;
  className?: string;
  /** Shown under the treatments. */
  detail?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { patient, appointmentTime } = appointment;
  const { clock, period } = clockTime(appointmentTime);

  return (
    <li
      className={cn(
        "relative flex items-center gap-3 border-b border-row-border py-3 last:border-b-0 md:gap-4",
        className
      )}
    >
      {href && (
        <Link
          href={href}
          aria-label={`Open appointment, ${patient.name} at ${clock} ${period}`}
          className="absolute inset-x-[-8px] inset-y-0 rounded-lg focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring/45"
        />
      )}
      <div className="pointer-events-none w-[62px] shrink-0 md:w-[92px]">
        <p
          className={cn(
            "text-lg leading-6 font-medium whitespace-nowrap tabular-nums",
            isLate && "text-wait-late"
          )}
        >
          {lead}
        </p>
        <p className="text-[13px] leading-[18px] text-muted-foreground">
          {leadNote}
        </p>
      </div>
      <div className="pointer-events-none min-w-0 flex-1">
        <p className="font-medium wrap-anywhere">{patient.name}</p>
        <p className="text-sm leading-5 wrap-anywhere text-muted-foreground">
          {treatmentNames(appointment)}
        </p>
        {detail}
      </div>
      <div className="relative flex shrink-0 gap-2">{children}</div>
    </li>
  );
}

function CallButton({
  appointment: { patient },
  className,
}: {
  appointment: Appointment;
  className?: string;
}) {
  return (
    <a
      href={`tel:+91${patient.phone}`}
      aria-label={`Call ${patient.name}`}
      className={cn(
        buttonVariants({ variant: "outline", size: "icon-lg" }),
        className
      )}
    >
      <Phone />
    </a>
  );
}

function HealthLine({ arrival }: { arrival: Arrival | undefined }) {
  const text = arrival?.healthFailed
    ? "Health alerts couldn’t be loaded"
    : arrival?.health;
  if (!text) return null;

  return (
    <p className="mt-[3px] flex items-start gap-1.5 text-sm leading-5 text-alert-foreground">
      <TriangleAlert
        aria-hidden="true"
        className="mt-[2.5px] size-[15px] shrink-0"
      />
      <span className="min-w-0 wrap-anywhere">
        <span className="sr-only">Health alert: </span>
        {text}
      </span>
    </p>
  );
}

function describeWait(minutes: number | null, isLoading: boolean) {
  if (isLoading) return { lead: "–", leadNote: "waiting" };
  if (minutes === null) return { lead: "–", leadNote: "time unknown" };
  if (minutes < 1) return { lead: "Now", leadNote: "arrived" };
  if (minutes < 100) return { lead: `${minutes} min`, leadNote: "waiting" };
  return {
    lead: `${Math.floor(minutes / 60)}h ${minutes % 60}m`,
    leadNote: "waiting",
  };
}

interface ListProps {
  appointments: Appointment[];
  /** The appointment whose new status is being saved. */
  savingId: string | null;
  linkTo: (appointment: Appointment) => string;
}

export function WaitingNow({
  appointments,
  arrivals,
  now,
  savingId,
  linkTo,
  onComplete,
}: ListProps & {
  /** Null while loading. */
  arrivals: Arrivals | null;
  /** HH:mm */
  now: string;
  onComplete: (appointment: Appointment) => void;
}) {
  const count = appointments.length;
  const rows = appointments
    .map((appointment) => {
      const arrival = arrivals?.[appointment.id];
      return { appointment, arrival, minutes: minutesWaited(arrival, now) };
    })
    .sort((a, b) => (b.minutes ?? 0) - (a.minutes ?? 0));

  return (
    <section
      id="waiting-now"
      aria-label="Waiting now"
      className="-mx-2 scroll-mt-4 rounded-2xl bg-surface-tint px-2 pt-4 pb-1 md:-mx-4 md:px-4"
    >
      <ListHeading title="Waiting now">
        <span className="text-muted-foreground">
          {count} {count === 1 ? "patient" : "patients"}
        </span>
      </ListHeading>
      {count === 0 ? (
        <EmptyList>Nobody is waiting right now</EmptyList>
      ) : (
        <ul>
          {rows.map(({ appointment, arrival, minutes }) => (
            <Row
              key={appointment.id}
              appointment={appointment}
              {...describeWait(minutes, !arrival)}
              isLate={minutes !== null && minutes >= LONG_WAIT}
              href={linkTo(appointment)}
              className="border-chart-3"
              detail={<HealthLine arrival={arrival} />}
            >
              <Button
                variant="brand"
                size="lg"
                className="max-md:px-3.5"
                aria-label={`Complete visit, ${appointment.patient.name}`}
                disabled={savingId !== null}
                onClick={() => onComplete(appointment)}
              >
                {savingId === appointment.id ? (
                  "Saving…"
                ) : (
                  <span>
                    Complete<span className="max-md:hidden"> visit</span>
                  </span>
                )}
              </Button>
            </Row>
          ))}
        </ul>
      )}
    </section>
  );
}

export function ComingUp({
  appointments,
  savingId,
  linkTo,
  onArrive,
}: ListProps & { onArrive: (appointment: Appointment) => void }) {
  return (
    <section id="coming-up" aria-label="Coming up" className="scroll-mt-4">
      <ListHeading title="Coming up">
        <Link
          href="/schedule"
          className="rounded-sm py-1.5 text-brand hover:underline focus-visible:outline-3 focus-visible:outline-ring/45"
        >
          Open schedule
        </Link>
      </ListHeading>
      {appointments.length === 0 ? (
        <EmptyList>No more appointments today</EmptyList>
      ) : (
        <ul>
          {appointments.map((appointment) => {
            const { clock, period } = clockTime(appointment.appointmentTime);

            return (
              <Row
                key={appointment.id}
                appointment={appointment}
                lead={clock}
                leadNote={period}
                href={linkTo(appointment)}
              >
                <CallButton appointment={appointment} className="max-md:hidden" />
                <Button
                  variant="outline"
                  size="lg"
                  className="px-4 max-md:px-3.5"
                  aria-label={`Mark as arrived, ${appointment.patient.name}`}
                  disabled={savingId !== null}
                  onClick={() => onArrive(appointment)}
                >
                  {savingId === appointment.id ? (
                    "Saving…"
                  ) : (
                    <span>
                      Mark <span className="max-md:hidden">as </span>arrived
                    </span>
                  )}
                </Button>
              </Row>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function FollowUp({
  appointments,
  failed,
  onRetry,
  onRebook,
}: {
  /** Null while loading. */
  appointments: Appointment[] | null;
  failed: boolean;
  onRetry: () => void;
  onRebook: (appointment: Appointment) => void;
}) {
  const [showAll, setShowAll] = useState(false);

  let content: React.ReactNode;
  if (failed) {
    content = (
      <div role="alert" className="flex items-center gap-3 py-3.5">
        <p>This list couldn’t be loaded</p>
        <Button variant="outline" className="max-md:h-11" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  } else if (!appointments) {
    content = (
      <p role="status" className="py-3.5 text-muted-foreground">
        Loading…
      </p>
    );
  } else if (appointments.length === 0) {
    content = <EmptyList>Everyone has a new booking</EmptyList>;
  } else {
    const shown = showAll
      ? appointments
      : appointments.slice(0, FOLLOW_UPS_SHOWN);

    content = (
      <>
        <ul className="mt-1">
          {shown.map((appointment) => {
            const { id, status, appointmentDate, patient } = appointment;

            return (
              <Row
                key={id}
                appointment={appointment}
                lead={`${dayOfMonth(appointmentDate)} ${shortMonth(appointmentDate)}`}
                leadNote={
                  status === "NO_SHOW" ? "Missed" : statusLabels.CANCELLED
                }
              >
                <CallButton appointment={appointment} />
                <Button
                  variant="outline"
                  size="lg"
                  className="px-4 font-medium text-brand hover:text-brand max-md:px-3.5"
                  aria-label={`Rebook ${patient.name}`}
                  onClick={() => onRebook(appointment)}
                >
                  Rebook
                </Button>
              </Row>
            );
          })}
        </ul>
        {shown.length < appointments.length && (
          <Button
            variant="ghost"
            size="lg"
            className="-ml-3 px-3 text-brand"
            onClick={() => setShowAll(true)}
          >
            Show all {appointments.length}
          </Button>
        )}
      </>
    );
  }

  return (
    <section aria-label="Follow up">
      <ListHeading title="Follow up" />
      <p className="text-muted-foreground">
        Missed or cancelled, and not booked again
      </p>
      {content}
    </section>
  );
}

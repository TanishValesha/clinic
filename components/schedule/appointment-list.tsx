import { ChevronRight } from "lucide-react";

import { PatientAvatar } from "@/components/patients/patient-avatar";
import { StatusBadge } from "@/components/schedule/status-badge";
import type { Appointment } from "@/lib/appointments";
import { clockTime } from "@/lib/days";
import { notAvailable } from "@/lib/not-available";
import { formatPhone } from "@/lib/patients";

const openAppointment = () => notAvailable("The appointment page");

function NameAndTags({ appointment }: { appointment: Appointment }) {
  const tags = [
    appointment.isWalkIn && "Walk-in",
    appointment.isOnline && "Online",
  ].filter((tag) => tag !== false);

  return (
    <span className="flex flex-wrap gap-x-2 font-medium">
      <span className="min-w-0 wrap-anywhere">{appointment.patient.name}</span>
      {tags.map((tag) => (
        <span
          key={tag}
          className="rounded-sm bg-secondary px-[7px] text-xs leading-5 font-normal whitespace-nowrap text-secondary-foreground"
        >
          {tag}
        </span>
      ))}
    </span>
  );
}

const treatmentNames = ({ treatments }: Appointment) =>
  treatments.map((treatment) => treatment.name).join(", ") ||
  "No treatment added";

function DesktopRow({ appointment }: { appointment: Appointment }) {
  const { clock, period } = clockTime(appointment.appointmentTime);

  return (
    <button
      type="button"
      onClick={openAppointment}
      className="hidden min-h-[66px] w-full grid-cols-[92px_minmax(0,1.1fr)_minmax(0,1.6fr)_104px_36px] items-center gap-x-4 text-left hover:bg-surface-tint/50 focus-visible:rounded-lg focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring/45 md:grid"
    >
      <span className="pl-1 whitespace-nowrap tabular-nums">
        <span className="text-lg leading-5 font-medium">{clock}</span>{" "}
        <span className="text-sm leading-5 text-muted-foreground">
          {period}
        </span>
      </span>
      <span className="flex min-w-0 items-center gap-3">
        <PatientAvatar
          name={appointment.patient.name}
          className="size-[38px] rounded-lg text-xs text-body-soft"
        />
        <span className="min-w-0 py-2">
          <NameAndTags appointment={appointment} />
          <span className="block text-sm leading-5 text-muted-foreground tabular-nums">
            {formatPhone(appointment.patient.phone)}
          </span>
        </span>
      </span>
      <span className="py-2 text-pretty wrap-anywhere text-body-soft">
        {treatmentNames(appointment)}
      </span>
      <span>
        <StatusBadge status={appointment.status} />
      </span>
      <span className="flex size-9 items-center justify-center text-muted-foreground">
        <ChevronRight aria-hidden="true" className="size-[18px]" />
      </span>
    </button>
  );
}

function PhoneRow({ appointment }: { appointment: Appointment }) {
  const { clock, period } = clockTime(appointment.appointmentTime);

  return (
    <button
      type="button"
      onClick={openAppointment}
      className="flex w-full items-start gap-3 px-4 py-[13px] text-left focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring/45 md:hidden"
    >
      <span className="w-11 shrink-0 tabular-nums">
        <span className="block text-[17px] leading-5 font-medium">{clock}</span>
        <span className="block text-[13px] leading-[18px] text-muted-foreground">
          {period}
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <NameAndTags appointment={appointment} />
        <span className="block text-[13px] leading-[18px] wrap-anywhere text-muted-foreground">
          {treatmentNames(appointment)}
        </span>
      </span>
      <StatusBadge status={appointment.status} />
    </button>
  );
}

export function AppointmentList({
  appointments,
}: {
  appointments: Appointment[];
}) {
  return (
    <ul>
      {appointments.map((appointment) => (
        <li key={appointment.id} className="border-b border-row-border">
          <DesktopRow appointment={appointment} />
          <PhoneRow appointment={appointment} />
        </li>
      ))}
    </ul>
  );
}

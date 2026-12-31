"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import {
  AppointmentHeader,
  type BackTo,
  DesktopBackLink,
  PhoneTopBar,
} from "@/components/appointment/appointment-header";
import { AppointmentSkeleton } from "@/components/appointment/appointment-loading";
import {
  HealthAlerts,
  PastVisits,
  PatientDetails,
} from "@/components/appointment/patient-panel";
import { RescheduleWindow } from "@/components/appointment/reschedule-window";
import { VisitNotes } from "@/components/appointment/visit-notes";
import { VisitTreatments } from "@/components/appointment/visit-treatments";
import {
  BookAppointmentWindow,
  type BookingRequest,
} from "@/components/booking/book-appointment-window";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";
import { PageFrame } from "@/components/layout/page-frame";
import { Button } from "@/components/ui/button";
import { useLoad } from "@/hooks/use-load";
import { useStatusChange } from "@/hooks/use-status-change";
import {
  type AppointmentDetails,
  fetchAppointment,
  fetchPastVisits,
} from "@/lib/appointments";
import { ApiError, fetchPatient } from "@/lib/patients";
import { formatTime } from "@/lib/times";

function LoadError({
  error,
  onRetry,
  backTo,
}: {
  error: unknown;
  onRetry: () => void;
  backTo: BackTo;
}) {
  const isMissing =
    error instanceof ApiError && (error.status === 404 || error.status === 400);

  return (
    <>
      <PhoneTopBar backTo={backTo} />
      <div className="px-7 pt-3.5 max-md:hidden">
        <DesktopBackLink to={backTo} />
      </div>
      <div
        role="alert"
        className="flex flex-col items-center gap-3.5 px-6 py-[72px] text-center"
      >
        <p className="font-medium md:text-[17px]">
          {isMissing
            ? "This appointment wasn’t found"
            : "The appointment couldn’t be loaded"}
        </p>
        {!isMissing && (
          <Button variant="outline" className="max-md:h-11" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    </>
  );
}

function Visit({
  appointment,
  backTo,
  onChange,
}: {
  appointment: AppointmentDetails;
  backTo: BackTo;
  /** Shows what has changed, after it was saved. */
  onChange: (change: Partial<AppointmentDetails>) => void;
}) {
  const { id, patient, appointmentDate, appointmentTime } = appointment;
  const [rescheduling, setRescheduling] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const record = useLoad(patient.id, (signal) =>
    fetchPatient(patient.id, signal)
  );
  const pastVisits = useLoad(
    `${patient.id}|${appointmentDate}|${appointmentTime}`,
    (signal) => fetchPastVisits(appointment, signal)
  );

  const { savingId, saveStatus } = useStatusChange((_, change) =>
    onChange(change)
  );

  return (
    <>
      <AppointmentHeader
        appointment={appointment}
        backTo={backTo}
        busy={savingId === id}
        onChangeStatus={(next) => saveStatus(appointment, next)}
        onReschedule={() => setRescheduling(true)}
        onCancel={() => setCancelling(true)}
      />

      {/* Two columns on wide screens. Otherwise one, with the alerts first */}
      <div className="flex flex-1 flex-col gap-6 px-4 pt-6 pb-[93px] md:px-7 md:pb-8 lg:flex-row lg:gap-0 lg:p-0">
        <div className="contents lg:flex lg:min-w-0 lg:flex-1 lg:flex-col lg:gap-8 lg:border-r lg:px-7 lg:pt-6 lg:pb-8">
          <VisitTreatments
            appointment={appointment}
            onChange={(treatments) => onChange({ treatments })}
          />
          <VisitNotes
            appointment={appointment}
            onSaved={(additionalNotes) => onChange({ additionalNotes })}
          />
        </div>
        <div className="contents lg:flex lg:w-[380px] lg:shrink-0 lg:flex-col lg:gap-7 lg:px-7 lg:pt-6 lg:pb-8">
          <HealthAlerts patient={record} className="max-lg:-order-1" />
          <PatientDetails patient={record} />
          <PastVisits visits={pastVisits} />
        </div>
      </div>

      <RescheduleWindow
        appointment={appointment}
        open={rescheduling}
        onClose={() => setRescheduling(false)}
        onMoved={(date, time) =>
          onChange({
            appointmentDate: date,
            appointmentTime: time,
            // On another day the patient has yet to arrive
            ...(date !== appointmentDate && { status: "SCHEDULED" }),
          })
        }
      />
      <ConfirmDialog
        open={cancelling}
        title="Cancel this appointment?"
        description={`${patient.name}, ${formatTime(appointmentTime.slice(0, 5))}`}
        keepLabel="Keep it"
        confirmLabel="Yes, cancel"
        onClose={() => setCancelling(false)}
        onConfirm={() => saveStatus(appointment, "CANCELLED")}
      />
    </>
  );
}

export function AppointmentScreen({
  id,
  backTo,
}: {
  id: string;
  /** The page it was opened from. */
  backTo: BackTo;
}) {
  const [booking, setBooking] = useState<BookingRequest | null>(null);
  const {
    data: appointment,
    error,
    retry,
    update,
  } = useLoad(id, (signal) => fetchAppointment(id, signal));

  let content = <AppointmentSkeleton backTo={backTo} />;
  if (appointment) {
    content = (
      <Visit
        appointment={appointment}
        backTo={backTo}
        onChange={(change) =>
          update((current) => ({ ...current, ...change }))
        }
      />
    );
  } else if (error) {
    content = <LoadError error={error} onRetry={retry} backTo={backTo} />;
  }

  return (
    <>
      <PageFrame
        action={
          <Button className="h-[42px] pr-[18px]" onClick={() => setBooking({})}>
            <Plus />
            Book appointment
          </Button>
        }
      >
        {content}
      </PageFrame>
      <BookAppointmentWindow
        request={booking}
        onClose={() => setBooking(null)}
      />
    </>
  );
}

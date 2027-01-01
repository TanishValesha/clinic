"use client";

import { useState } from "react";

import { AppointmentColumns } from "@/components/appointment/appointment-columns";
import {
  AppointmentHeader,
  DesktopBackLink,
  PhoneTopBar,
} from "@/components/appointment/appointment-header";
import { AppointmentSkeleton } from "@/components/appointment/appointment-skeleton";
import {
  CompleteWindow,
  useCompleteWindow,
} from "@/components/appointment/complete-window";
import {
  HealthAlerts,
  PastVisits,
  PatientDetails,
} from "@/components/appointment/patient-panel";
import { RescheduleWindow } from "@/components/appointment/reschedule-window";
import { VisitCharge } from "@/components/appointment/visit-charge";
import { VisitNotes } from "@/components/appointment/visit-notes";
import { VisitRemark } from "@/components/appointment/visit-remark";
import { VisitTreatments } from "@/components/appointment/visit-treatments";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";
import { Button } from "@/components/ui/button";
import { useLoad } from "@/hooks/use-load";
import { useStatusChange } from "@/hooks/use-status-change";
import {
  type AppointmentDetails,
  fetchAppointment,
  fetchPastVisits,
} from "@/lib/appointments";
import { type BackLink, profileFromAppointment } from "@/lib/back-links";
import { ApiError, fetchPatient } from "@/lib/patients";
import { formatTime } from "@/lib/times";

function LoadError({
  error,
  onRetry,
  backTo,
}: {
  error: unknown;
  onRetry: () => void;
  backTo: BackLink;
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
  backTo: BackLink;
  /** Shows what has changed, after it was saved. */
  onChange: (change: Partial<AppointmentDetails>) => void;
}) {
  const { id, patient, appointmentDate, appointmentTime } = appointment;
  const [rescheduling, setRescheduling] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const completing = useCompleteWindow();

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
        onChangeStatus={(next) => {
          if (next === "COMPLETED") completing.open(appointment);
          else void saveStatus(appointment, next);
        }}
        onReschedule={() => setRescheduling(true)}
        onCancel={() => setCancelling(true)}
      />

      <AppointmentColumns
        main={
          <>
            <VisitTreatments
              appointment={appointment}
              onChange={(treatments) => onChange({ treatments })}
            />
            {appointment.status === "COMPLETED" && (
              <>
                <VisitCharge appointment={appointment} />
                <VisitRemark
                  appointment={appointment}
                  onSaved={(completionRemark) => onChange({ completionRemark })}
                />
              </>
            )}
            <VisitNotes
              appointment={appointment}
              onSaved={(additionalNotes) => onChange({ additionalNotes })}
            />
          </>
        }
        aside={
          <>
            <HealthAlerts patient={record} className="max-lg:-order-1" />
            <PatientDetails
              patient={record}
              profileHref={profileFromAppointment(id, patient.id, backTo)}
            />
            <PastVisits visits={pastVisits} />
          </>
        }
      />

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
      <CompleteWindow
        {...completing.props}
        savingId={savingId}
        onComplete={(item, remark) => saveStatus(item, "COMPLETED", remark)}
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
  backTo: BackLink;
}) {
  const {
    data: appointment,
    error,
    retry,
    update,
  } = useLoad(id, (signal) => fetchAppointment(id, signal));

  if (appointment) {
    return (
      <Visit
        appointment={appointment}
        backTo={backTo}
        onChange={(change) => update((current) => ({ ...current, ...change }))}
      />
    );
  }
  if (error) {
    return <LoadError error={error} onRetry={retry} backTo={backTo} />;
  }
  return <AppointmentSkeleton backTo={backTo} />;
}

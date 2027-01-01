"use client";

import { useState } from "react";
import { toast } from "sonner";

import { RescheduleWindow } from "@/components/appointment/reschedule-window";
import {
  BookAppointmentWindow,
  type BookingRequest,
} from "@/components/booking/book-appointment-window";
import { LoadProblem } from "@/components/layout/load-problem";
import { EditPatientWindow } from "@/components/patients/edit-patient-window";
import { VisitPath } from "@/components/patients/visit-path";
import { RecordPaymentWindow } from "@/components/payments/record-payment-window";
import { DuesButton, PendingDues } from "@/components/profile/pending-dues";
import { ProfileAppointments } from "@/components/profile/profile-appointments";
import {
  ProfileDetails,
  TreatmentCounts,
} from "@/components/profile/profile-details";
import {
  DesktopBackLink,
  PhoneTopBar,
  ProfileHeader,
} from "@/components/profile/profile-header";
import {
  PanelRow,
  ProfileColumns,
  ProfileFrame,
} from "@/components/profile/profile-layout";
import {
  DetailsSkeleton,
  PathSkeleton,
  ProfileSkeleton,
  VisitsSkeleton,
} from "@/components/profile/profile-skeleton";
import {
  NextVisitPanel,
  PreviousVisitPanel,
} from "@/components/profile/visit-panels";
import { Button } from "@/components/ui/button";
import { useLoad } from "@/hooks/use-load";
import { useToday } from "@/hooks/use-today";
import {
  type Appointment,
  fetchPatientAppointments,
  statusLabels,
} from "@/lib/appointments";
import type { BackLink } from "@/lib/back-links";
import { dayOfMonth, longMonth } from "@/lib/days";
import {
  describeGap,
  sharesDay,
  shortVisitDate,
  suggestedDate,
  summariseVisits,
  treatmentNames,
  visitDate,
  visitsTitle,
} from "@/lib/patient-visits";
import {
  ApiError,
  fetchPatient,
  type PatientRecord,
  updatePatient,
} from "@/lib/patients";
import { fetchAccount, type PatientAccount } from "@/lib/payments";
import { formatTime } from "@/lib/times";

function LoadError({
  error,
  back,
  onRetry,
}: {
  error: unknown;
  back: BackLink;
  onRetry: () => void;
}) {
  const isMissing =
    error instanceof ApiError && (error.status === 404 || error.status === 400);

  return (
    <>
      <PhoneTopBar back={back} />
      <div className="px-7 pt-3.5 max-md:hidden">
        <DesktopBackLink back={back} />
      </div>
      <div
        role="alert"
        className="flex flex-col items-center gap-3.5 px-6 py-[72px] text-center"
      >
        <p className="font-medium md:text-[17px]">
          {isMissing
            ? "This patient wasn’t found"
            : "The patient couldn’t be loaded"}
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

const pointKinds = {
  SCHEDULED: "booked",
  ARRIVED: "booked",
  COMPLETED: "completed",
  NO_SHOW: "missed",
  CANCELLED: "cancelled",
} as const;

const describeVisit = (visit: Appointment, today: string) =>
  `${visitDate(visit.appointmentDate, today)} at ${formatTime(visit.appointmentTime)}, ${treatmentNames(visit)}, ${statusLabels[visit.status].toLowerCase()}`;

function Profile({
  patient,
  visits: { data: appointments, error, retry: reload },
  account,
  today,
  back,
  onChange,
  onBook,
}: {
  patient: PatientRecord;
  visits: { data: Appointment[] | null; error: unknown; retry: () => void };
  account: { data: PatientAccount | null; error: unknown; retry: () => void };
  today: string;
  back: BackLink;
  /** Shows what has changed, after or while it is saved. */
  onChange: (change: Partial<PatientRecord>) => void;
  /** The day to start with can be left out. */
  onBook: (day?: string | null) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);
  const [collecting, setCollecting] = useState(false);
  /** Counts the times it was opened, so that each payment starts new. */
  const [paymentCount, setPaymentCount] = useState(0);
  const [savingOptOut, setSavingOptOut] = useState(false);
  /** Null for the latest visit, also when there is a newer one later. */
  const [selectedId, setSelectedId] = useState<string | null>(null);

  async function saveOptOut(whatsappOptOut: boolean) {
    setSavingOptOut(true);
    onChange({ whatsappOptOut });

    try {
      await updatePatient(patient.id, { whatsappOptOut });
    } catch {
      onChange({ whatsappOptOut: !whatsappOptOut });
      toast.error("The WhatsApp choice wasn’t saved. Please try again.");
    } finally {
      setSavingOptOut(false);
    }
  }

  const dues = {
    account,
    patientName: patient.name,
    onCollect: () => {
      setPaymentCount((count) => count + 1);
      setCollecting(true);
    },
  };

  let path: React.ReactNode;
  let main: React.ReactNode;
  let treatments: React.ReactNode;

  if (appointments) {
    const { latest, completed, next } = summariseVisits(appointments, today);
    const completedDays = completed.map((visit) => visit.appointmentDate);
    const suggested = suggestedDate(completedDays, today);
    // The next visit has a panel of its own
    const selectable = appointments.filter((visit) => visit !== next);
    const selected =
      selectable.find((visit) => visit.id === selectedId) ?? latest;
    const bookNext = patient.isArchived ? undefined : () => onBook(suggested);

    path = (
      <section
        aria-label="Visits over time"
        className="flex flex-col gap-1 md:gap-1.5 md:pt-3"
      >
        <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-0.5">
          <h2 className="text-lg leading-6 font-medium">
            {visitsTitle(completedDays, today)}
          </h2>
          <p className="text-muted-foreground">{describeGap(completedDays)}</p>
        </div>
        <VisitPath
          className="-mx-4 px-4 md:-mx-7 md:px-7"
          points={appointments.map((visit) => ({
            id: visit.id,
            kind: pointKinds[visit.status],
            label: shortVisitDate(visit.appointmentDate, today),
            time: sharesDay(visit, appointments)
              ? formatTime(visit.appointmentTime)
              : undefined,
            description:
              visit === next
                ? `Next visit, ${dayOfMonth(visit.appointmentDate)} ${longMonth(visit.appointmentDate)} at ${formatTime(visit.appointmentTime)}`
                : describeVisit(visit, today),
          }))}
          selectedId={selected?.id ?? null}
          onSelect={setSelectedId}
          nextId={next?.id ?? null}
          onBook={bookNext}
        />
      </section>
    );
    main = (
      <>
        <PanelRow>
          <PreviousVisitPanel
            appointments={selectable}
            completed={completed}
            selected={selected}
            today={today}
            onSelect={setSelectedId}
          />
          <NextVisitPanel
            next={next}
            suggested={suggested}
            today={today}
            onReschedule={() => setRescheduling(true)}
            onBook={bookNext}
          />
        </PanelRow>
        <ProfileAppointments appointments={appointments} today={today} />
        {next && (
          <RescheduleWindow
            appointment={next}
            open={rescheduling}
            onClose={() => setRescheduling(false)}
            onMoved={reload}
          />
        )}
      </>
    );
    treatments = <TreatmentCounts completed={completed} />;
  } else if (error) {
    // Never "No visits yet", which would be wrong
    main = <LoadProblem text="Visits couldn’t be loaded" onRetry={reload} />;
  } else {
    path = <PathSkeleton />;
    main = <VisitsSkeleton />;
  }

  return (
    <>
      <ProfileHeader
        patient={patient}
        back={back}
        dues={<DuesButton {...dues} />}
        onEdit={() => setEditing(true)}
        onBook={() => onBook()}
      >
        {path}
      </ProfileHeader>
      <ProfileColumns
        main={main}
        aside={
          <>
            {/* Together, or the dues would push the details down later */}
            {account.data || account.error ? (
              <div className="flex flex-col gap-6">
                <PendingDues {...dues} today={today} />
                <ProfileDetails
                  patient={patient}
                  savingOptOut={savingOptOut}
                  onOptOut={saveOptOut}
                />
              </div>
            ) : (
              <DetailsSkeleton />
            )}
            {treatments}
          </>
        }
      />

      {paymentCount > 0 && (
        <RecordPaymentWindow
          key={paymentCount}
          patient={patient}
          open={collecting}
          onClose={() => setCollecting(false)}
          onChanged={account.retry}
        />
      )}
      <EditPatientWindow
        patient={patient}
        open={editing}
        onClose={() => setEditing(false)}
        onSaved={(saved) => {
          onChange(saved);
          toast(`${saved.name} updated`);
        }}
      />
    </>
  );
}

export function ProfileScreen({ id, back }: { id: string; back: BackLink }) {
  const today = useToday();
  const [booking, setBooking] = useState<BookingRequest | null>(null);
  const {
    data: patient,
    error,
    retry,
    update,
  } = useLoad(id, (signal) => fetchPatient(id, signal));
  const visits = useLoad(id, (signal) => fetchPatientAppointments(id, signal));
  const account = useLoad(id, (signal) => fetchAccount(id, signal));

  if (error) {
    return (
      <ProfileFrame>
        <LoadError error={error} back={back} onRetry={retry} />
      </ProfileFrame>
    );
  }

  function book(day: string | null = null) {
    if (!patient) return;
    const { name, phone } = patient;
    setBooking({ day, patient: { id, name, phone } });
  }

  return (
    <>
      <ProfileFrame onBook={patient?.isArchived ? undefined : () => book()}>
        {patient && today ? (
          <Profile
            patient={patient}
            visits={visits}
            account={account}
            today={today}
            back={back}
            onChange={(change) =>
              update((current) => ({ ...current, ...change }))
            }
            onBook={book}
          />
        ) : (
          <ProfileSkeleton back={back} />
        )}
      </ProfileFrame>
      <BookAppointmentWindow
        request={booking}
        onClose={() => setBooking(null)}
        onBooked={visits.retry}
      />
    </>
  );
}

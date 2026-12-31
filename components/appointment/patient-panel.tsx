import { TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Appointment } from "@/lib/appointments";
import { fullDate } from "@/lib/days";
import { notAvailable } from "@/lib/not-available";
import { formatAge, type PatientRecord } from "@/lib/patients";
import { cn } from "@/lib/utils";
import {
  bloodGroups,
  genders,
  readMedicalHistory,
} from "@/lib/validations/patient-form.schema";

/** Something that loads separately from the appointment. */
interface Loaded<Data> {
  /** Null until it has loaded. */
  data: Data | null;
  error: unknown;
  retry: () => void;
}

const headingStyle = "text-[17px] leading-6 font-medium";
const factsStyle = "grid grid-cols-[112px_minmax(0,1fr)] gap-x-3 gap-y-[9px]";

function FactSkeletons({ count }: { count: number }) {
  return Array.from({ length: count }, (_, row) => (
    <div key={row} className="contents">
      <Skeleton className="my-[3px] h-3.5 w-[72px]" />
      <Skeleton className="my-0.5 h-4 w-28" />
    </div>
  ));
}

function LoadProblem({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <p>{text}</p>
      <Button variant="outline" className="max-md:h-11" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

/**
 * What to know before treating the patient. It never says that there is
 * nothing to watch for, only that nothing has been recorded.
 */
export function HealthAlerts({
  patient: { data: patient, error, retry },
  className,
}: {
  patient: Loaded<PatientRecord>;
  className?: string;
}) {
  if (!patient) {
    return (
      <section
        aria-label="Health alerts"
        className={cn("rounded-[14px] border bg-muted px-[18px] py-4", className)}
      >
        <h2 className={cn(headingStyle, "mb-3")}>Health alerts</h2>
        {error ? (
          <LoadProblem
            text="Health alerts couldn’t be loaded. Check with the patient before treatment."
            onRetry={retry}
          />
        ) : (
          <div
            role="status"
            aria-label="Loading health alerts"
            className={factsStyle}
          >
            <FactSkeletons count={3} />
          </div>
        )}
      </section>
    );
  }

  const { conditions, notes } = readMedicalHistory(patient);
  const alerts = [
    { name: "Allergies", value: patient.allergies },
    { name: "Conditions", value: conditions.join(", ") },
    { name: "Medicines", value: patient.currentMeds },
    { name: "Notes", value: notes },
  ].filter(({ value }) => value?.trim());

  if (alerts.length === 0) {
    return (
      <section
        aria-label="Health alerts"
        className={cn("rounded-[14px] border bg-muted px-[18px] py-4", className)}
      >
        <h2 className={headingStyle}>Health alerts</h2>
        <p className="mt-1 text-muted-foreground">
          Nothing recorded yet. Check with the patient before treatment.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="Health alerts"
      className={cn(
        "rounded-[14px] border border-alert-border bg-alert-bg px-[18px] py-4",
        className
      )}
    >
      <h2
        className={cn(
          headingStyle,
          "flex items-center gap-[9px] text-alert-foreground"
        )}
      >
        <TriangleAlert aria-hidden="true" className="size-[18px]" />
        Health alerts
      </h2>
      <dl className={cn(factsStyle, "mt-3")}>
        {alerts.map(({ name, value }) => (
          <div key={name} className="contents">
            <dt className="text-sm leading-5 text-alert-foreground">{name}</dt>
            <dd className="font-medium wrap-anywhere whitespace-pre-line">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const labelOf = (
  options: readonly { value: string; label: string }[],
  value: string | null
) => options.find((option) => option.value === value)?.label;

export function PatientDetails({
  patient: { data: patient, error, retry },
  className,
}: {
  patient: Loaded<PatientRecord>;
  className?: string;
}) {
  const facts = patient && [
    {
      name: "Age",
      value: patient.birthdate ? formatAge(patient.birthdate) : null,
    },
    { name: "Gender", value: labelOf(genders, patient.gender) },
    { name: "Blood group", value: labelOf(bloodGroups, patient.bloodGroup) },
    {
      name: "WhatsApp",
      value: patient.whatsappOptOut ? "Opted out" : "Gets messages",
    },
  ];

  let content: React.ReactNode;
  if (facts) {
    content = (
      <dl className={factsStyle}>
        {facts.map(({ name, value }) => (
          <div key={name} className="contents">
            <dt className="text-sm leading-5 text-muted-foreground">{name}</dt>
            <dd className={cn(!value && "text-muted-foreground")}>
              {value ?? "Not recorded"}
            </dd>
          </div>
        ))}
      </dl>
    );
  } else if (error) {
    content = (
      <LoadProblem text="Details couldn’t be loaded" onRetry={retry} />
    );
  } else {
    content = (
      <div
        role="status"
        aria-label="Loading patient details"
        className={factsStyle}
      >
        <FactSkeletons count={4} />
      </div>
    );
  }

  return (
    <section
      aria-label="Patient details"
      className={cn("flex flex-col gap-3", className)}
    >
      <div className="flex min-h-8 items-center justify-between gap-3">
        <h2 className={headingStyle}>Patient details</h2>
        <button
          type="button"
          className="relative rounded-sm text-brand after:absolute after:-inset-x-2 after:-inset-y-3 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring/45"
          onClick={() => notAvailable("The patient profile")}
        >
          View profile
        </button>
      </div>
      {content}
    </section>
  );
}

export function PastVisits({
  visits: { data: visits, error, retry },
  className,
}: {
  visits: Loaded<Appointment[]>;
  className?: string;
}) {
  let content: React.ReactNode;
  if (error) {
    content = (
      <LoadProblem text="Past visits couldn’t be loaded" onRetry={retry} />
    );
  } else if (!visits) {
    content = (
      <div role="status" aria-label="Loading past visits">
        {[1, 2].map((row) => (
          <div
            key={row}
            className="flex h-[61px] flex-col justify-center gap-2 border-b"
          >
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3.5 w-28" />
          </div>
        ))}
      </div>
    );
  } else if (visits.length === 0) {
    content = (
      <p className="text-muted-foreground">No earlier visits recorded</p>
    );
  } else {
    content = (
      <ul>
        {visits.map(({ id, treatments, appointmentDate }) => (
          <li key={id} className="border-b py-2.5">
            <p className="wrap-anywhere">
              {treatments.map(({ name }) => name).join(", ") ||
                "No treatment added"}
            </p>
            <p className="text-sm leading-5 text-muted-foreground">
              {fullDate(appointmentDate)}
            </p>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section
      aria-label="Past visits"
      className={cn("flex flex-col gap-1.5", className)}
    >
      <h2 className={headingStyle}>Past visits</h2>
      {content}
    </section>
  );
}

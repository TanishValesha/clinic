import { Switch } from "@/components/ui/switch";
import type { Appointment } from "@/lib/appointments";
import { countTreatments } from "@/lib/patient-visits";
import { formatPhone, type PatientRecord } from "@/lib/patients";
import { cn } from "@/lib/utils";
import {
  bloodGroups,
  readMedicalHistory,
} from "@/lib/validations/patient-form.schema";

export const detailNames = [
  "Phone",
  "Email",
  "Locality",
  "Blood group",
  "Allergies",
  "Conditions",
  "Medicines",
  "Notes",
] as const;

export const detailsStyle =
  "grid grid-cols-[116px_minmax(0,1fr)] gap-x-3 gap-y-[11px]";

export function ProfileDetails({
  patient,
  savingOptOut,
  onOptOut,
}: {
  patient: PatientRecord;
  savingOptOut: boolean;
  onOptOut: (optOut: boolean) => void;
}) {
  const { conditions, notes } = readMedicalHistory(patient);
  const values: Record<
    (typeof detailNames)[number],
    string | null | undefined
  > = {
    Phone: formatPhone(patient.phone),
    Email: patient.email,
    Locality: patient.locality,
    "Blood group": bloodGroups.find(({ value }) => value === patient.bloodGroup)
      ?.label,
    Allergies: patient.allergies,
    Conditions: conditions.join(", "),
    Medicines: patient.currentMeds,
    Notes: notes,
  };

  return (
    <section aria-label="Details" className="flex flex-col gap-3.5">
      <h2 className="text-lg leading-6 font-medium">Details</h2>
      <dl className={detailsStyle}>
        {detailNames.map((name) => {
          const value = values[name]?.trim();

          return (
            <div key={name} className="contents">
              <dt className="text-sm leading-5 text-muted-foreground">
                {name}
              </dt>
              <dd
                className={cn(
                  "wrap-anywhere whitespace-pre-line",
                  !value && "text-muted-foreground"
                )}
              >
                {value || "Not recorded"}
              </dd>
            </div>
          );
        })}
      </dl>

      <label className="mt-1 flex cursor-pointer has-data-disabled:cursor-default items-center gap-3.5 border-t pt-4">
        <span className="min-w-0 flex-1">
          <span id="profile-opt-out-label" className="block">
            Opt out of WhatsApp communication
          </span>
          <span
            id="profile-opt-out-note"
            className="block text-[13px] leading-[18px] text-muted-foreground"
          >
            {patient.whatsappOptOut
              ? "This patient won’t get WhatsApp messages"
              : "This patient will get WhatsApp messages"}
          </span>
        </span>
        <Switch
          aria-labelledby="profile-opt-out-label"
          aria-describedby="profile-opt-out-note"
          checked={patient.whatsappOptOut}
          // Not disabled, which would lose the keyboard's place
          readOnly={savingOptOut}
          disabled={patient.isArchived}
          onCheckedChange={onOptOut}
        />
      </label>
    </section>
  );
}

export function TreatmentCounts({ completed }: { completed: Appointment[] }) {
  const treatments = countTreatments(completed);
  if (completed.length < 2 || treatments.length === 0) return null;

  return (
    <section aria-label="Treatments so far" className="flex flex-col gap-3.5">
      <h2 className="text-lg leading-6 font-medium">Treatments so far</h2>
      <ul className="flex flex-col gap-3.5">
        {treatments.map(({ name, count }) => (
          <li key={name} className="flex flex-col gap-1.5">
            <div className="flex justify-between gap-3">
              <span className="min-w-0 wrap-anywhere">{name}</span>
              <span className="font-medium tabular-nums">{count}</span>
            </div>
            <div aria-hidden="true" className="h-1.5 rounded-full bg-chart-5">
              <div
                className="h-full rounded-full bg-chart-4"
                style={{ width: `${(count / treatments[0].count) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

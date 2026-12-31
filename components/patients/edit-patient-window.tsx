import { useMemo } from "react";

import { PatientWindow } from "@/components/patients/patient-window";
import { type PatientRecord, updatePatient } from "@/lib/patients";
import {
  toFormValues,
  toPatientInput,
} from "@/lib/validations/patient-form.schema";

export function EditPatientWindow({
  patient,
  open,
  onClose,
  onSaved,
}: {
  patient: PatientRecord;
  open: boolean;
  onClose: () => void;
  onSaved: (patient: PatientRecord) => void;
}) {
  const values = useMemo(() => toFormValues(patient), [patient]);

  return (
    <PatientWindow
      open={open}
      title="Edit patient"
      action="Save changes"
      busyAction="Saving…"
      failure="The changes weren’t saved. Please try again."
      values={values}
      save={async (changed) =>
        onSaved(await updatePatient(patient.id, toPatientInput(changed, patient)))
      }
      onClose={onClose}
    />
  );
}

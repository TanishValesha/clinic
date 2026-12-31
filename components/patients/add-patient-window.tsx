import { PatientWindow } from "@/components/patients/patient-window";
import { createPatient, type PatientRow } from "@/lib/patients";
import {
  emptyPatient,
  toPatientInput,
} from "@/lib/validations/patient-form.schema";

export function AddPatientWindow({
  open,
  onClose,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  onAdded: (patient: PatientRow) => void;
}) {
  return (
    <PatientWindow
      open={open}
      title="Add patient"
      action="Add patient"
      busyAction="Adding…"
      failure="The patient wasn’t added. Please try again."
      values={emptyPatient}
      save={async (values) => onAdded(await createPatient(toPatientInput(values)))}
      onClose={onClose}
    />
  );
}

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormWindow } from "@/components/layout/form-window";
import {
  AddPatientForm,
  NAME_FIELD_ID,
} from "@/components/patients/add-patient-form";
import { ApiError, createPatient, type PatientRow } from "@/lib/patients";
import {
  emptyPatient,
  type PatientFormValues,
  patientFormSchema,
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
  const [saveError, setSaveError] = useState<string | null>(null);

  // Held here rather than in the form, so that turning a tablet doesn't lose
  // what was typed when the dialog changes into a drawer
  const form = useForm<PatientFormValues>({
    resolver: zodResolver(patientFormSchema),
    defaultValues: emptyPatient,
    shouldFocusError: false,
  });
  const { isDirty, isSubmitting } = form.formState;

  function close() {
    onClose();
    form.reset(emptyPatient);
    setSaveError(null);
  }

  async function save(values: PatientFormValues) {
    setSaveError(null);

    try {
      const patient = await createPatient(toPatientInput(values));
      close();
      onAdded(patient);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        form.setError(
          "phone",
          { message: "A patient with this phone number already exists" },
          { shouldFocus: true }
        );
        return;
      }

      setSaveError("The patient wasn’t added. Please try again.");
    }
  }

  return (
    <FormWindow
      open={open}
      title="Add patient"
      description={
        <>
          Fields marked <span className="text-destructive">*</span> are required
        </>
      }
      hasChanges={isDirty}
      busy={isSubmitting}
      firstFieldId={NAME_FIELD_ID}
      onClose={close}
    >
      {(requestClose) => (
        <AddPatientForm
          form={form}
          saveError={saveError}
          onSubmit={save}
          onCancel={requestClose}
        />
      )}
    </FormWindow>
  );
}

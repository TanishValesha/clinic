"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormWindow } from "@/components/layout/form-window";
import {
  NAME_FIELD_ID,
  PatientForm,
} from "@/components/patients/patient-form";
import { ApiError } from "@/lib/patients";
import {
  type PatientFormValues,
  patientFormSchema,
} from "@/lib/validations/patient-form.schema";

/** The patient form in a window, for adding and editing. */
export function PatientWindow({
  open,
  title,
  action,
  busyAction,
  failure,
  values,
  save,
  onClose,
}: {
  open: boolean;
  title: string;
  action: string;
  busyAction: string;
  /** Shown when saving fails. */
  failure: string;
  /** What is filled in at first. */
  values: PatientFormValues;
  save: (values: PatientFormValues) => Promise<void>;
  onClose: () => void;
}) {
  const [saveError, setSaveError] = useState<string | null>(null);

  // Held here rather than in the form, so that turning a tablet doesn't lose
  // what was typed when the dialog changes into a drawer
  const form = useForm<PatientFormValues>({
    resolver: zodResolver(patientFormSchema),
    defaultValues: values,
    // Follows a patient who changes, but never replaces what was typed
    values,
    resetOptions: { keepDirtyValues: true },
    shouldFocusError: false,
  });
  const { isDirty, isSubmitting } = form.formState;

  function close() {
    onClose();
    // Without this it would keep what was typed, as `resetOptions` says
    form.reset(values, { keepDirtyValues: false });
    setSaveError(null);
  }

  async function submit(submitted: PatientFormValues) {
    setSaveError(null);

    try {
      await save(submitted);
      close();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        form.setError(
          "phone",
          { message: "A patient with this phone number already exists" },
          { shouldFocus: true }
        );
        return;
      }

      setSaveError(failure);
    }
  }

  return (
    <FormWindow
      open={open}
      title={title}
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
        <PatientForm
          form={form}
          action={action}
          busyAction={busyAction}
          saveError={saveError}
          onSubmit={submit}
          onCancel={requestClose}
        />
      )}
    </FormWindow>
  );
}

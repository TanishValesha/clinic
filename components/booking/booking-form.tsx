"use client";

import { Controller, FormProvider, type UseFormReturn } from "react-hook-form";

import { dateFieldId, DateTimeFields } from "@/components/booking/date-time-fields";
import { PatientPicker } from "@/components/booking/patient-picker";
import { TreatmentPicker } from "@/components/booking/treatment-picker";
import {
  fieldProps,
  focusFirstError,
  FormField,
  FormFooter,
  FormSection,
} from "@/components/layout/form-parts";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { BookingFormValues } from "@/lib/validations/booking-form.schema";

export const PATIENT_FIELD_ID = "booking-patient";
const ID_PREFIX = "booking";

function OptionSwitch({
  id,
  label,
  note,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  note: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex min-h-[60px] cursor-pointer items-center gap-3 rounded-[12px] border border-outline-border px-3.5 py-2.5 has-data-checked:border-chart-2/70 has-data-checked:bg-surface-tint/80">
      <span className="flex min-w-0 flex-1 flex-col">
        <span id={`${id}-label`}>{label}</span>
        <span
          id={`${id}-note`}
          className="text-[13px] leading-[18px] text-muted-foreground"
        >
          {note}
        </span>
      </span>
      <Switch
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-note`}
        checked={checked}
        onCheckedChange={onChange}
      />
    </label>
  );
}

export function BookingForm({
  form,
  saveError,
  onSubmit,
  onCancel,
}: {
  form: UseFormReturn<BookingFormValues>;
  saveError: string | null;
  onSubmit: (values: BookingFormValues) => Promise<void>;
  onCancel: () => void;
}) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit, focusFirstError)}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 md:px-7">
          <FormSection title="Patient" className="gap-y-3 py-[18px]">
            <FormField
              id={PATIENT_FIELD_ID}
              label="Patient"
              required
              error={errors.patient?.message}
            >
              <Controller
                control={control}
                name="patient"
                render={({ field }) => (
                  <PatientPicker
                    {...fieldProps(PATIENT_FIELD_ID, errors.patient)}
                    required
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onChange={(patient) => {
                      field.onChange(patient);
                      // The search box and the patient card replace each other
                      const next = patient ? dateFieldId(ID_PREFIX) : PATIENT_FIELD_ID;
                      setTimeout(() => document.getElementById(next)?.focus());
                    }}
                  />
                )}
              />
            </FormField>
          </FormSection>

          <FormSection title="Appointment details" className="gap-y-3 py-[18px]">
            <DateTimeFields idPrefix={ID_PREFIX} />

            <div
              role="group"
              aria-labelledby="booking-type-label"
              className="flex flex-col gap-1.5"
            >
              <span
                id="booking-type-label"
                className="text-sm leading-5 text-body-soft"
              >
                Appointment type
              </span>
              <div className="grid gap-2.5 md:grid-cols-2">
                <Controller
                  control={control}
                  name="isWalkIn"
                  rules={{ deps: "time" }}
                  render={({ field }) => (
                    <OptionSwitch
                      id="booking-walk-in"
                      label="Walk-in appointment"
                      note="Came without booking"
                      checked={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
                <Controller
                  control={control}
                  name="isOnline"
                  render={({ field }) => (
                    <OptionSwitch
                      id="booking-online"
                      label="Online appointment"
                      note="Video or phone call"
                      checked={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
              </div>
            </div>

            <FormField id="booking-notes" label="Additional notes">
              <Textarea id="booking-notes" {...register("additionalNotes")} />
            </FormField>
          </FormSection>

          <FormSection title="Treatments" className="gap-y-3 py-[18px]">
            <FormField id="booking-treatments" label="Add treatments">
              <Controller
                control={control}
                name="treatments"
                render={({ field }) => (
                  <TreatmentPicker
                    id="booking-treatments"
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </FormField>
          </FormSection>
        </div>

        <FormFooter
          action="Book appointment"
          busyAction="Booking…"
          busy={isSubmitting}
          error={saveError}
          onCancel={onCancel}
        />
      </form>
    </FormProvider>
  );
}

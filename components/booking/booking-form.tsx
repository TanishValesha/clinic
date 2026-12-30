"use client";

import { useEffect, useState } from "react";
import {
  type Control,
  Controller,
  type UseFormReturn,
  useWatch,
} from "react-hook-form";

import { PatientPicker } from "@/components/booking/patient-picker";
import { TimeField } from "@/components/booking/time-field";
import { TreatmentPicker } from "@/components/booking/treatment-picker";
import { DateField } from "@/components/layout/date-field";
import {
  fieldProps,
  focusFirstError,
  FormField,
  FormFooter,
  FormSection,
} from "@/components/layout/form-parts";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { type Appointment, fetchAppointments } from "@/lib/appointments";
import { findClash, suggestedTime } from "@/lib/booking";
import { todayInIndia } from "@/lib/days";
import { formatTime, timeInIndia } from "@/lib/times";
import type { BookingFormValues } from "@/lib/validations/booking-form.schema";

export const PATIENT_FIELD_ID = "booking-patient";
const DATE_FIELD_ID = "booking-date";
const TIME_FIELD_ID = "booking-time";

/** The patient who already has this time, or null. */
function useClash(date: string, time: string) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);

  useEffect(() => {
    if (!date) return;

    const controller = new AbortController();
    fetchAppointments(date, date, controller.signal).then(
      (loaded) => {
        if (!controller.signal.aborted) setAppointments(loaded);
      },
      () => {
        // Only a warning is lost. The API still checks the time when saving
      }
    );

    return () => controller.abort();
  }, [date]);

  return findClash(appointments, date, time)?.patient.name ?? null;
}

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

function ClashWarning({
  id,
  control,
}: {
  id: string;
  control: Control<BookingFormValues>;
}) {
  const [date, time] = useWatch({ control, name: ["date", "time"] });
  const name = useClash(date, time);

  return (
    <p
      id={id}
      role="status"
      className="text-[13px] leading-[18px] text-status-arrived-foreground empty:hidden"
    >
      {name && `${name} is already booked at ${formatTime(time)}`}
    </p>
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
    getValues,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  return (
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
                    const next = patient ? DATE_FIELD_ID : PATIENT_FIELD_ID;
                    setTimeout(() => document.getElementById(next)?.focus());
                  }}
                />
              )}
            />
          </FormField>
        </FormSection>

        <FormSection title="Appointment details" className="gap-y-3 py-[18px]">
          <div className="grid grid-cols-2 gap-4">
            <FormField
              id={DATE_FIELD_ID}
              label="Date"
              required
              error={errors.date?.message}
            >
              <Controller
                control={control}
                name="date"
                rules={{ deps: "time" }}
                render={({ field }) => (
                  <DateField
                    {...fieldProps(DATE_FIELD_ID, errors.date)}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onChange={field.onChange}
                    min={todayInIndia()}
                  />
                )}
              />
            </FormField>

            <FormField
              id={TIME_FIELD_ID}
              label="Time"
              required
              error={errors.time?.message}
            >
              <Controller
                control={control}
                name="time"
                render={({ field }) => (
                  <TimeField
                    {...fieldProps(TIME_FIELD_ID, errors.time)}
                    aria-describedby={`${TIME_FIELD_ID}-error ${TIME_FIELD_ID}-clash`}
                    required
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onChange={field.onChange}
                    suggest={() =>
                      suggestedTime(getValues("date"), {
                        day: todayInIndia(),
                        time: timeInIndia(),
                      })
                    }
                  />
                )}
              />
              <ClashWarning id={`${TIME_FIELD_ID}-clash`} control={control} />
            </FormField>
          </div>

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
  );
}

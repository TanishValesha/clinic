"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import {
  BookingForm,
  PATIENT_FIELD_ID,
} from "@/components/booking/booking-form";
import { FormWindow } from "@/components/layout/form-window";
import { createAppointment } from "@/lib/appointments";
import { explainBookingError } from "@/lib/booking";
import { dayOfMonth, shortMonth, todayInIndia } from "@/lib/days";
import { formatTime } from "@/lib/times";
import {
  bookingFormSchema,
  type BookingFormValues,
  type BookingPatient,
  emptyBooking,
  toAppointmentInput,
} from "@/lib/validations/booking-form.schema";

/** What is filled in when the window opens. */
export interface BookingRequest {
  /** YYYY-MM-DD. Today if it is missing or has passed. */
  day?: string | null;
  patient?: BookingPatient;
}

/** Open while there is a request. Set a new request each time it is opened. */
export function BookAppointmentWindow({
  request,
  onClose,
  onBooked,
}: {
  request: BookingRequest | null;
  onClose: () => void;
  /** Called with the date of the new appointment, YYYY-MM-DD. */
  onBooked?: (date: string) => void;
}) {
  const [saveError, setSaveError] = useState<string | null>(null);

  // Held here rather than in the form, so that turning a tablet doesn't lose
  // what was filled in when the dialog changes into a drawer
  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: emptyBooking(""),
    shouldFocusError: false,
  });
  const { reset, setError } = form;
  const { isDirty, isSubmitting } = form.formState;

  useEffect(() => {
    if (!request) return;

    const today = todayInIndia();
    const { day, patient } = request;
    reset(emptyBooking(day && day > today ? day : today, patient));
  }, [request, reset]);

  function close() {
    onClose();
    setSaveError(null);
  }

  async function save(values: BookingFormValues) {
    if (!values.patient) return;
    setSaveError(null);

    try {
      await createAppointment(toAppointmentInput(values, values.patient));
    } catch (error) {
      const { field, message } = explainBookingError(error, values);

      if (field) setError(field, { message }, { shouldFocus: true });
      else setSaveError(message);
      return;
    }

    close();
    const { date, time } = values;
    toast(
      `${values.patient.name} booked, ${dayOfMonth(date)} ${shortMonth(date)} at ${formatTime(time)}`
    );
    onBooked?.(date);
  }

  return (
    <FormWindow
      open={request !== null}
      title="Book appointment"
      description={
        <>
          Fields marked <span className="text-destructive">*</span> are required
        </>
      }
      hasChanges={isDirty}
      busy={isSubmitting}
      firstFieldId={PATIENT_FIELD_ID}
      onClose={close}
    >
      {(requestClose) => (
        <BookingForm
          form={form}
          saveError={saveError}
          onSubmit={save}
          onCancel={requestClose}
        />
      )}
    </FormWindow>
  );
}

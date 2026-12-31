import { useEffect, useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";

import { TimeField } from "@/components/booking/time-field";
import { DateField } from "@/components/layout/date-field";
import { fieldProps, FormField } from "@/components/layout/form-parts";
import { type Appointment, fetchAppointments } from "@/lib/appointments";
import { findClash, suggestedTime } from "@/lib/booking";
import { todayInIndia } from "@/lib/days";
import { formatTime, timeInIndia } from "@/lib/times";

interface DateTimeValues {
  /** YYYY-MM-DD */
  date: string;
  /** HH:mm, or what was typed if it can't be read as a time. */
  time: string;
}

export const dateFieldId = (idPrefix: string) => `${idPrefix}-date`;

/** The patient who already has this time, or null. */
function useClash({ date, time }: DateTimeValues, ignoredId?: string) {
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

  const others = appointments.filter(({ id }) => id !== ignoredId);
  return findClash(others, date, time)?.patient.name ?? null;
}

function ClashWarning({ id, ignoredId }: { id: string; ignoredId?: string }) {
  const { control } = useFormContext<DateTimeValues>();
  const [date, time] = useWatch({ control, name: ["date", "time"] });
  const name = useClash({ date, time }, ignoredId);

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

/**
 * The date and time of an appointment, side by side. Use it inside a
 * `FormProvider` whose form has a `date` and a `time`.
 */
export function DateTimeFields({
  idPrefix,
  appointmentId,
}: {
  idPrefix: string;
  /** The appointment being moved, which doesn't clash with itself. */
  appointmentId?: string;
}) {
  const {
    control,
    getValues,
    formState: { errors },
  } = useFormContext<DateTimeValues>();

  const dateId = dateFieldId(idPrefix);
  const timeId = `${idPrefix}-time`;

  return (
    <div className="grid grid-cols-2 gap-4">
      <FormField
        id={dateId}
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
              {...fieldProps(dateId, errors.date)}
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
        id={timeId}
        label="Time"
        required
        error={errors.time?.message}
      >
        <Controller
          control={control}
          name="time"
          render={({ field }) => (
            <TimeField
              {...fieldProps(timeId, errors.time)}
              aria-describedby={`${timeId}-error ${timeId}-clash`}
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
        <ClashWarning id={`${timeId}-clash`} ignoredId={appointmentId} />
      </FormField>
    </div>
  );
}

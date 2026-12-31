import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import {
  dateFieldId,
  DateTimeFields,
} from "@/components/booking/date-time-fields";
import {
  focusFirstError,
  FormFooter,
  FormSection,
} from "@/components/layout/form-parts";
import { FormWindow } from "@/components/layout/form-window";
import { type AppointmentDetails, reschedule } from "@/lib/appointments";
import { dayOfMonth, longMonth } from "@/lib/days";
import { ApiError, formatPhone } from "@/lib/patients";
import { formatTime } from "@/lib/times";
import {
  type RescheduleFormValues,
  rescheduleFormSchema,
} from "@/lib/validations/reschedule-form.schema";

const ID_PREFIX = "reschedule";

/** What to tell the user, and the field to show it under if there is one. */
function explain(error: unknown): { field?: "time"; message: string } {
  if (error instanceof ApiError) {
    if (error.status === 409 && error.message.includes("already booked")) {
      return {
        field: "time",
        message: "This time is already booked. Choose another time",
      };
    }
    if (error.status === 409) {
      return { message: "Only a booked appointment can be moved for now." };
    }
    if (error.status === 400 && error.message.includes("in the future")) {
      return { field: "time", message: "This time has already passed" };
    }
  }
  return { message: "The new time wasn’t saved. Please try again." };
}

export function RescheduleWindow({
  appointment,
  open,
  onClose,
  onMoved,
}: {
  appointment: Pick<
    AppointmentDetails,
    "id" | "patient" | "appointmentDate" | "appointmentTime"
  >;
  open: boolean;
  onClose: () => void;
  onMoved: (date: string, time: string) => void;
}) {
  const { id, patient, appointmentDate } = appointment;
  const appointmentTime = appointment.appointmentTime.slice(0, 5);
  const [saveError, setSaveError] = useState<string | null>(null);

  const form = useForm<RescheduleFormValues>({
    resolver: zodResolver(rescheduleFormSchema),
    defaultValues: { date: appointmentDate, time: appointmentTime },
    shouldFocusError: false,
  });
  const { reset, setError } = form;
  const { isDirty, isSubmitting } = form.formState;

  useEffect(() => {
    if (open) reset({ date: appointmentDate, time: appointmentTime });
  }, [open, appointmentDate, appointmentTime, reset]);

  function close() {
    onClose();
    setSaveError(null);
  }

  async function save({ date, time }: RescheduleFormValues) {
    setSaveError(null);

    if (date !== appointmentDate || time !== appointmentTime) {
      try {
        await reschedule(id, date, time);
      } catch (error) {
        const { field, message } = explain(error);

        if (field) setError(field, { message }, { shouldFocus: true });
        else setSaveError(message);
        return;
      }

      onMoved(date, time);
      toast(
        `Moved to ${formatTime(time)}, ${dayOfMonth(date)} ${longMonth(date)}`
      );
    }
    close();
  }

  return (
    <FormWindow
      open={open}
      size="small"
      title="Reschedule"
      description={`${patient.name}, ${formatPhone(patient.phone)}`}
      hasChanges={isDirty}
      busy={isSubmitting}
      firstFieldId={dateFieldId(ID_PREFIX)}
      onClose={close}
    >
      {(requestClose) => (
        <FormProvider {...form}>
          <form
            noValidate
            onSubmit={form.handleSubmit(save, focusFirstError)}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 md:px-7">
              <FormSection title="New date and time" className="gap-y-3 py-[18px]">
                <DateTimeFields idPrefix={ID_PREFIX} appointmentId={id} />
              </FormSection>
            </div>
            <FormFooter
              action="Save new time"
              busyAction="Saving…"
              busy={isSubmitting}
              error={saveError}
              onCancel={requestClose}
            />
          </form>
        </FormProvider>
      )}
    </FormWindow>
  );
}

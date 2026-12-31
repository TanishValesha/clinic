import { useState } from "react";
import { toast } from "sonner";

import {
  type Appointment,
  type AppointmentDetails,
  type AppointmentStatus,
  changeStatus,
  fetchAppointment,
} from "@/lib/appointments";
import { describeChange, explainStatusError } from "@/lib/visit-status";

/**
 * Saves a new status and says how it went. `onChange` gets what is different
 * now, also when someone else turned out to have changed the appointment.
 */
export function useStatusChange(
  onChange: (id: string, change: Partial<AppointmentDetails>) => void,
  describe = describeChange
) {
  const [savingId, setSavingId] = useState<string | null>(null);

  async function saveStatus(
    appointment: Omit<Appointment, "patientId">,
    next: AppointmentStatus
  ) {
    const { id, status, patient } = appointment;
    setSavingId(id);

    try {
      await changeStatus(id, next);
      onChange(id, { status: next });
      toast(describe(patient.name, status, next));
    } catch (error) {
      // It may have been refused because someone else changed it meanwhile
      const latest = await fetchAppointment(id).catch(() => null);

      if (latest && latest.status !== status) {
        onChange(id, latest);
        toast.error("Someone else has just changed this appointment");
      } else {
        toast.error(explainStatusError(error, appointment, next));
      }
    } finally {
      setSavingId(null);
    }
  }

  return { savingId, saveStatus };
}

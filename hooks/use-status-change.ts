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

  /** Gives false when the appointment still has the same status. */
  async function saveStatus(
    appointment: Omit<Appointment, "patientId">,
    next: AppointmentStatus,
    /** Only for completing a visit. */
    remark: string | null = null
  ) {
    const { id, status, patient } = appointment;
    setSavingId(id);

    try {
      await changeStatus(id, next, remark);
      onChange(id, { status: next, completionRemark: remark });
      toast(describe(patient.name, status, next));
      return true;
    } catch (error) {
      // It may have been refused because someone else changed it meanwhile
      const latest = await fetchAppointment(id).catch(() => null);

      if (latest && latest.status !== status) {
        onChange(id, latest);
        toast.error("Someone else has just changed this appointment");
        return true;
      }
      toast.error(explainStatusError(error, appointment, next));
      return false;
    } finally {
      setSavingId(null);
    }
  }

  return { savingId, saveStatus };
}

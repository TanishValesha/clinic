import { useRef } from "react";
import { toast } from "sonner";

import {
  TreatmentList,
  TreatmentPicker,
} from "@/components/booking/treatment-picker";
import { FormField } from "@/components/layout/form-parts";
import { type AppointmentDetails, saveDetails } from "@/lib/appointments";
import { ApiError } from "@/lib/patients";
import { isOpen } from "@/lib/visit-status";

type Treatments = AppointmentDetails["treatments"];

function explain(error: unknown, treatments: Treatments) {
  if (error instanceof ApiError) {
    if (error.status === 409) {
      return "Treatments can only be changed on a booked or arrived visit";
    }
    if (error.status === 400) {
      return treatments.length === 0
        ? "The last treatment can’t be removed yet. Add another one first"
        : "This treatment is no longer offered";
    }
  }
  return "The treatments weren’t saved. Please try again.";
}

/** Treatments are saved as soon as one is added or removed. */
export function VisitTreatments({
  appointment: { id, status, treatments },
  onChange,
}: {
  appointment: AppointmentDetails;
  onChange: (treatments: Treatments) => void;
}) {
  // Saved one at a time, so that a slow save can't undo a later one
  const waiting = useRef<Treatments | null>(null);
  const lastSaved = useRef<Treatments | null>(null);

  async function save(next: Treatments) {
    onChange(next);
    waiting.current = next;
    if (lastSaved.current) return;

    lastSaved.current = treatments;
    while (waiting.current) {
      const saving: Treatments = waiting.current;
      waiting.current = null;

      try {
        await saveDetails(id, { treatmentIds: saving.map((item) => item.id) });
        lastSaved.current = saving;
      } catch (error) {
        // A later change that is still waiting holds the whole list
        if (!waiting.current) {
          onChange(lastSaved.current);
          toast.error(explain(error, saving));
        }
      }
    }
    lastSaved.current = null;
  }

  return (
    <section aria-label="Treatments" className="flex flex-col gap-3.5">
      <h2 className="text-[17px] leading-6 font-medium">Treatments</h2>
      {isOpen(status) ? (
        <FormField id="visit-treatments" label="Add treatments">
          <TreatmentPicker
            id="visit-treatments"
            side="bottom"
            className="gap-3.5 max-md:scroll-mb-[154px]"
            value={treatments}
            onChange={save}
          />
        </FormField>
      ) : treatments.length > 0 ? (
        <TreatmentList treatments={treatments} />
      ) : (
        <p className="text-muted-foreground">No treatment added</p>
      )}
    </section>
  );
}

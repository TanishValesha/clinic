import { useState } from "react";

import { FormField, FormFooter } from "@/components/layout/form-parts";
import { FormWindow } from "@/components/layout/form-window";
import { Textarea } from "@/components/ui/textarea";
import type { Appointment } from "@/lib/appointments";
import { formatTime } from "@/lib/times";
import { REMARK_LENGTH } from "@/lib/validations/appointment.schema";

type Visit = Omit<Appointment, "patientId">;

const REMARK_ID = "complete-remark";

/** Which visit the window is for. Spread `props` on a `CompleteWindow`. */
export function useCompleteWindow() {
  // Kept after closing, so that the window can close with its animation
  const [visit, setVisit] = useState<Visit | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [opening, setOpening] = useState(0);

  return {
    open: (next: Visit) => {
      setVisit(next);
      setOpening((count) => count + 1);
      setIsOpen(true);
    },
    props: { visit, opening, isOpen, onClose: () => setIsOpen(false) },
  };
}

interface CompleteWindowProps {
  visit: Visit | null;
  /** Counts the openings, so that each one starts empty. */
  opening: number;
  isOpen: boolean;
  onClose: () => void;
  savingId: string | null;
  /** Gives false when the visit wasn't completed. */
  onComplete: (visit: Visit, remark: string | null) => Promise<boolean>;
}

function CompleteForm({
  visit,
  isOpen,
  onClose,
  savingId,
  onComplete,
}: CompleteWindowProps & { visit: Visit }) {
  const [remark, setRemark] = useState("");
  const busy = savingId === visit.id;

  async function complete(event: React.FormEvent) {
    event.preventDefault();
    // Stays open after a failure, so that the remark isn't lost
    if (!busy && (await onComplete(visit, remark.trim() || null))) onClose();
  }

  return (
    <FormWindow
      open={isOpen}
      size="compact"
      title="Complete visit"
      description={`${visit.patient.name}, ${formatTime(visit.appointmentTime.slice(0, 5))}`}
      hasChanges={remark.trim() !== ""}
      busy={busy}
      firstFieldId={REMARK_ID}
      onClose={onClose}
    >
      {(requestClose) => (
        <form
          noValidate
          onSubmit={complete}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-[18px] pb-[22px] md:px-6">
            <FormField id={REMARK_ID} label="Remark">
              <Textarea
                id={REMARK_ID}
                className="h-28"
                maxLength={REMARK_LENGTH}
                placeholder="Optional, such as how the visit went"
                value={remark}
                onChange={(event) => setRemark(event.target.value)}
              />
            </FormField>
          </div>
          <FormFooter
            action="Complete visit"
            busyAction="Saving…"
            busy={busy}
            error={null}
            variant="brand"
            onCancel={requestClose}
          />
        </form>
      )}
    </FormWindow>
  );
}

/** Asks for a remark before a visit is completed. */
export const CompleteWindow = ({ visit, ...props }: CompleteWindowProps) =>
  visit && <CompleteForm key={props.opening} visit={visit} {...props} />;

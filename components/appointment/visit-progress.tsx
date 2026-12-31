import { Check } from "lucide-react";

import {
  type AppointmentDetails,
  type AppointmentStatus,
  statusLabels,
} from "@/lib/appointments";
import { cn } from "@/lib/utils";

const steps: AppointmentStatus[] = ["SCHEDULED", "ARRIVED", "COMPLETED"];

/** How far the visit has come, or why it isn't taking place. */
export function VisitProgress({
  appointment: { status, patient },
}: {
  appointment: AppointmentDetails;
}) {
  const current = steps.indexOf(status);

  if (current === -1) {
    return (
      <p className="rounded-lg bg-row-border px-3.5 py-2.5 text-body-soft">
        {status === "CANCELLED"
          ? "This appointment was cancelled."
          : `${patient.name.trim().split(/\s+/)[0]} did not come for this appointment.`}
      </p>
    );
  }

  return (
    <ol
      aria-label="Visit progress"
      className="flex max-w-[620px] text-sm leading-5 max-[359px]:text-[13px] md:pt-1.5"
    >
      {steps.map((step, index) => {
        const isDone = index < current || status === "COMPLETED";
        const isCurrent = index === current;
        const isLast = index === steps.length - 1;

        return (
          <li
            key={step}
            aria-current={isCurrent ? "step" : undefined}
            className={cn(
              "flex items-center gap-[9px] max-[359px]:gap-1",
              !isLast && "flex-1"
            )}
          >
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full border-2",
                isDone || isCurrent
                  ? "border-brand"
                  : "border-timeline-upcoming-border",
                isDone && "bg-brand text-brand-foreground"
              )}
            >
              {isDone && <Check aria-hidden="true" className="size-3.5" />}
            </span>
            <span
              className={cn(
                "whitespace-nowrap",
                !isDone && !isCurrent && "text-muted-foreground",
                isCurrent && "font-medium"
              )}
            >
              {statusLabels[step]}
              {isDone && !isCurrent && <span className="sr-only">, done</span>}
            </span>
            {!isLast && (
              <span
                className={cn(
                  "mr-[9px] h-0.5 min-w-1 flex-1 max-[359px]:mr-1",
                  isDone ? "bg-brand" : "bg-input"
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

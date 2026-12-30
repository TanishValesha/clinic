import type { AppointmentStatus } from "@/lib/appointments";
import { cn } from "@/lib/utils";

const inactive = "bg-status-inactive text-status-inactive-foreground";

const statuses: Record<AppointmentStatus, { label: string; colors: string }> = {
  SCHEDULED: {
    label: "Booked",
    colors: "bg-status-booked text-status-booked-foreground",
  },
  ARRIVED: {
    label: "Arrived",
    colors: "bg-status-arrived text-status-arrived-foreground",
  },
  COMPLETED: {
    label: "Completed",
    colors: "bg-status-completed text-status-completed-foreground",
  },
  NO_SHOW: { label: "Did not come", colors: inactive },
  CANCELLED: { label: "Cancelled", colors: inactive },
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const { label, colors } = statuses[status];

  return (
    <span
      className={cn(
        "inline-block rounded-[7px] px-[9px] py-0.5 text-[13px] font-medium whitespace-nowrap md:rounded-md md:px-[11px] md:py-1 md:text-sm md:leading-5",
        colors
      )}
    >
      {label}
    </span>
  );
}

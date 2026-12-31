import { type AppointmentStatus, statusLabels } from "@/lib/appointments";
import { cn } from "@/lib/utils";

const inactive = "bg-status-inactive text-status-inactive-foreground";

const colors: Record<AppointmentStatus, string> = {
  SCHEDULED: "bg-status-booked text-status-booked-foreground",
  ARRIVED: "bg-status-arrived text-status-arrived-foreground",
  COMPLETED: "bg-status-completed text-status-completed-foreground",
  NO_SHOW: inactive,
  CANCELLED: inactive,
};

export function StatusBadge({
  status,
  className,
}: {
  status: AppointmentStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-block rounded-[7px] px-[9px] py-0.5 text-[13px] font-medium whitespace-nowrap md:rounded-md md:px-[11px] md:py-1 md:text-sm md:leading-5",
        colors[status],
        className
      )}
    >
      {statusLabels[status]}
    </span>
  );
}

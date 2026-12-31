import { Ellipsis } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { canChangeStatus } from "@/lib/appointment-status";
import { type AppointmentStatus, statusLabels } from "@/lib/appointments";
import { canReschedule, previousStatus } from "@/lib/visit-status";

export interface VisitActions {
  /** Saves a new status straight away. */
  onChangeStatus: (status: AppointmentStatus) => void;
  onReschedule: () => void;
  /** Asks before cancelling. */
  onCancel: () => void;
}

const itemStyle = "min-h-11 rounded-[9px] px-3 text-[15px] leading-5";

/** The "..." menu, with only what the visit's status allows. */
export function MoreMenu({
  status,
  busy,
  onChangeStatus,
  onReschedule,
  onCancel,
}: VisitActions & { status: AppointmentStatus; busy: boolean }) {
  const previous = previousStatus[status];
  const canMoveBack = previous && canChangeStatus(status, previous);

  const isEmpty =
    !canReschedule(status) &&
    !canMoveBack &&
    !canChangeStatus(status, "NO_SHOW") &&
    !canChangeStatus(status, "CANCELLED");
  if (isEmpty) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={busy}
        render={
          <Button variant="outline" size="icon-lg" aria-label="More actions" />
        }
      >
        <Ellipsis className="size-[18px]" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={6}
        className="w-[268px] rounded-[14px] border border-input p-1.5 shadow-xl shadow-primary/15 ring-0"
      >
        {canReschedule(status) && (
          <DropdownMenuItem className={itemStyle} onClick={onReschedule}>
            Reschedule
          </DropdownMenuItem>
        )}
        {canChangeStatus(status, "NO_SHOW") && (
          <DropdownMenuItem
            className={itemStyle}
            onClick={() => onChangeStatus("NO_SHOW")}
          >
            Did not come
          </DropdownMenuItem>
        )}
        {canMoveBack && (
          <DropdownMenuItem
            className={itemStyle}
            onClick={() => onChangeStatus(previous)}
          >
            Move back to {statusLabels[previous]}
          </DropdownMenuItem>
        )}
        {canChangeStatus(status, "CANCELLED") && (
          <DropdownMenuItem
            variant="destructive"
            className={itemStyle}
            onClick={onCancel}
          >
            Cancel appointment
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

import { Ellipsis } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { type AppointmentStatus, statusLabels } from "@/lib/appointments";
import { isOpen, previousStatus } from "@/lib/visit-status";

export interface VisitActions {
  /** Saves a new status straight away. */
  onChangeStatus: (status: AppointmentStatus) => void;
  onReschedule: () => void;
  /** Asks before cancelling. */
  onCancel: () => void;
}

const itemStyle = "min-h-11 rounded-[9px] px-3 text-[15px] leading-5";

/** The "..." menu, with everything the visit's status allows. */
export function MoreMenu({
  status,
  busy,
  onChangeStatus,
  onReschedule,
  onCancel,
}: VisitActions & { status: AppointmentStatus; busy: boolean }) {
  const previous = previousStatus[status];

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
        {isOpen(status) && (
          <>
            <DropdownMenuItem className={itemStyle} onClick={onReschedule}>
              Reschedule
            </DropdownMenuItem>
            <DropdownMenuItem
              className={itemStyle}
              onClick={() => onChangeStatus("NO_SHOW")}
            >
              Did not come
            </DropdownMenuItem>
          </>
        )}
        {previous && (
          <DropdownMenuItem
            className={itemStyle}
            onClick={() => onChangeStatus(previous)}
          >
            Move back to {statusLabels[previous]}
          </DropdownMenuItem>
        )}
        {isOpen(status) && (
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

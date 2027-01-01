import { Select } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";

import { formatRupees } from "@/lib/patients";
import type { VisitOption } from "@/lib/payment-options";
import { cn } from "@/lib/utils";

function VisitText({
  option,
  className,
}: {
  option: VisitOption;
  className?: string;
}) {
  return (
    <>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">{option.title}</span>
        <span className="truncate text-sm leading-[18px] text-muted-foreground">
          {option.detail}
        </span>
      </span>
      <span className={cn("tabular-nums", className)}>
        {formatRupees(option.due)}
      </span>
    </>
  );
}

/** What is paid for when there is only one unpaid visit. */
export function OnlyVisit({ option }: { option: VisitOption }) {
  return (
    <div className="flex min-h-14 items-center gap-3 rounded-lg bg-surface-tint px-3.5 py-2">
      <VisitText option={option} className="font-medium" />
    </div>
  );
}

/** Chooses the visit that is paid for. Its label has the id `${id}-label`. */
export function VisitSelect({
  id,
  options,
  value,
  onChange,
}: {
  id: string;
  options: VisitOption[];
  value: VisitOption;
  onChange: (option: VisitOption) => void;
}) {
  return (
    <Select.Root
      value={value.id}
      onValueChange={(next) => {
        const option = options.find((other) => other.id === next);
        if (option) onChange(option);
      }}
    >
      <Select.Trigger
        id={id}
        aria-labelledby={`${id}-label ${id}`}
        className="flex min-h-14 w-full items-center gap-3 rounded-lg border border-input bg-background py-2 pr-3 pl-3.5 text-left focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-ring/45"
      >
        <VisitText option={value} className="font-medium" />
        <ChevronDown
          aria-hidden="true"
          className="size-[18px] shrink-0 text-muted-foreground"
        />
      </Select.Trigger>

      <Select.Portal>
        <Select.Positioner
          side="bottom"
          align="start"
          sideOffset={6}
          alignItemWithTrigger={false}
          className="isolate z-50"
        >
          <Select.Popup className="max-h-(--available-height) w-(--anchor-width) overflow-y-auto overscroll-contain rounded-[14px] border border-input bg-popover p-1.5 text-base leading-5 text-popover-foreground shadow-xl shadow-primary/15 outline-hidden md:text-[15px]">
            {options.map((option) => (
              <Select.Item
                key={option.id}
                value={option.id}
                className="flex min-h-[54px] cursor-pointer items-center gap-2.5 rounded-[9px] px-2.5 py-[7px] outline-hidden select-none data-highlighted:bg-secondary data-selected:bg-secondary"
              >
                <span className="flex w-[18px] shrink-0 text-brand">
                  <Select.ItemIndicator>
                    <Check aria-hidden="true" className="size-[18px]" />
                  </Select.ItemIndicator>
                </span>
                <VisitText option={option} />
              </Select.Item>
            ))}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

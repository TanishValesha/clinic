"use client";

import { CalendarDays } from "lucide-react";
import { useRef, useState } from "react";

import { DayCalendar } from "@/components/layout/day-calendar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { shortDate } from "@/lib/days";

/**
 * A date chosen from a calendar. Put it in a `FormField` with the same id,
 * which gives it its name.
 */
export function DateField({
  id,
  value,
  onChange,
  min,
  max,
  startMonth,
  pickYear,
  canClear,
  ...buttonProps
}: Omit<
  React.ComponentProps<typeof PopoverTrigger>,
  "id" | "value" | "onChange" | "children" | "className"
> & {
  id: string;
  /** YYYY-MM-DD, or empty. */
  value: string;
  onChange: (day: string) => void;
  /** The first and last days that can be chosen, as YYYY-MM-DD. */
  min?: string;
  max?: string;
  /** A day in the month to open on while nothing is chosen. */
  startMonth?: string;
  /** Adds month and year lists, for dates that are far away. */
  pickYear?: boolean;
  canClear?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const popup = useRef<HTMLDivElement>(null);

  function choose(day: string) {
    onChange(day);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        {...buttonProps}
        id={id}
        aria-labelledby={`${id}-label ${id}`}
        className="flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-input bg-background px-3 text-left focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-ring/45 aria-invalid:border-destructive"
      >
        {value ? (
          <span className="truncate tabular-nums">{shortDate(value)}</span>
        ) : (
          <span className="truncate text-muted-foreground">Select a date</span>
        )}
        <CalendarDays
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground max-[359px]:hidden"
        />
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={6}
        ref={popup}
        // The chosen day, or the first one that can be chosen
        initialFocus={() =>
          popup.current?.querySelector<HTMLElement>("[data-day][tabindex='0']")
        }
        aria-label="Choose a date"
        className="max-h-(--available-height) w-auto gap-1 overflow-y-auto rounded-[14px] text-base md:text-[15px]"
      >
        <DayCalendar
          value={value}
          onChoose={choose}
          min={min}
          max={max}
          startMonth={startMonth}
          pickYear={pickYear}
        />
        {canClear && value && (
          <Button
            variant="ghost"
            className="text-brand hover:text-brand max-md:h-11"
            onClick={() => choose("")}
          >
            Clear
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}

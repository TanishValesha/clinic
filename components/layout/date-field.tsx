"use client";

import { CalendarDays } from "lucide-react";
import { useRef, useState } from "react";
import type { DropdownProps } from "react-day-picker";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { shortDate, todayInIndia } from "@/lib/days";

/** The calendar works with local dates, and the forms with YYYY-MM-DD. */
function toLocalDate(day: string) {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
}

function toDay(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The calendar's month and year lists, in the app's own style. */
function CalendarDropdown({
  value,
  options = [],
  onChange,
  "aria-label": label,
}: DropdownProps) {
  return (
    <Select
      value={String(value)}
      onValueChange={(next) =>
        // The calendar only reads the value from the event
        onChange?.({
          target: { value: next },
        } as React.ChangeEvent<HTMLSelectElement>)
      }
    >
      <SelectTrigger
        aria-label={label}
        className="h-10 gap-1 px-2.5 font-medium max-md:h-11"
      >
        <SelectValue>
          {(current: string) =>
            options.find((option) => String(option.value) === current)?.label
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        alignItemWithTrigger={false}
        sideOffset={6}
        className="max-h-[min(280px,var(--available-height))]"
      >
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={String(option.value)}
            disabled={option.disabled}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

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
        <Calendar
          mode="single"
          required
          weekStartsOn={1}
          today={toLocalDate(todayInIndia())}
          selected={value ? toLocalDate(value) : undefined}
          onSelect={(date: Date) => choose(toDay(date))}
          defaultMonth={toLocalDate(value || startMonth || todayInIndia())}
          startMonth={min ? toLocalDate(min) : undefined}
          endMonth={max ? toLocalDate(max) : undefined}
          disabled={[
            ...(min ? [{ before: toLocalDate(min) }] : []),
            ...(max ? [{ after: toLocalDate(max) }] : []),
          ]}
          captionLayout={pickYear ? "dropdown" : "label"}
          reverseYears
          components={{ Dropdown: CalendarDropdown }}
          classNames={{
            // Lies over the month and year lists, so only its arrows take clicks
            nav: "pointer-events-none absolute inset-x-0 top-0 flex w-full items-center justify-between *:pointer-events-auto",
            week: "mt-1 flex w-full",
            today:
              "rounded-(--cell-radius) bg-accent font-medium text-accent-foreground",
          }}
          className="p-0 [--cell-size:--spacing(10)] max-md:min-[360px]:[--cell-size:--spacing(11)] [&_[data-slot=button]]:text-[15px]"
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

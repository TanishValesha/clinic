import type { DropdownProps } from "react-day-picker";

import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { todayInIndia } from "@/lib/days";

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

/** A month of days to choose one from, as YYYY-MM-DD. */
export function DayCalendar({
  value,
  onChoose,
  min,
  max,
  startMonth,
  pickYear,
  classNames,
  ...look
}: {
  /** Can be empty. */
  value: string;
  onChoose: (day: string) => void;
  /** The first and last days that can be chosen. */
  min?: string;
  max?: string;
  /** A day in the month to open on while nothing is chosen. */
  startMonth?: string;
  /** Adds month and year lists, for dates that are far away. */
  pickYear?: boolean;
} & Pick<
  React.ComponentProps<typeof Calendar>,
  "classNames" | "buttonVariant" | "showOutsideDays" | "formatters"
>) {
  return (
    <Calendar
      mode="single"
      required
      weekStartsOn={1}
      today={toLocalDate(todayInIndia())}
      selected={value ? toLocalDate(value) : undefined}
      onSelect={(date: Date) => onChoose(toDay(date))}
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
      {...look}
      classNames={{
        // Lies over the month and year lists, so only its arrows take clicks
        nav: "pointer-events-none absolute inset-x-0 top-0 flex w-full items-center justify-between *:pointer-events-auto",
        week: "mt-1 flex w-full",
        today:
          "rounded-(--cell-radius) bg-accent font-medium text-accent-foreground",
        ...classNames,
      }}
      className="p-0 [--cell-size:--spacing(10)] max-md:min-[360px]:[--cell-size:--spacing(11)] [&_[data-slot=button]]:text-[15px]"
    />
  );
}

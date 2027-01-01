import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";

import { DayCalendar } from "@/components/layout/day-calendar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { addDays, weekday } from "@/lib/days";
import { dayAndMonth } from "@/lib/day-payments";

/** "Today, 29 December", or "Saturday, 26 December" */
function describeDay(day: string, today: string) {
  const name =
    day === today
      ? "Today"
      : day === addDays(today, -1)
        ? "Yesterday"
        : weekday(day);
  const year = day.slice(0, 4);

  return `${name}, ${dayAndMonth(day)}${year === today.slice(0, 4) ? "" : ` ${year}`}`;
}

/** Steps through the days until today, or opens a calendar. */
export function DayPicker({
  day,
  today,
  onChange,
}: {
  /** Null until today is known. */
  day: string | null;
  today: string | null;
  onChange: (day: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const popup = useRef<HTMLDivElement>(null);

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        aria-label="Previous day"
        disabled={!day}
        onClick={() => day && onChange(addDays(day, -1))}
        className="size-11 p-0 md:size-[42px]"
      >
        <ChevronLeft className="size-[18px]" />
      </Button>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          disabled={!day}
          render={
            <Button
              variant="outline"
              className="h-11 min-w-0 flex-1 px-3 font-medium md:h-[42px] md:min-w-[232px]"
            />
          }
        >
          <Calendar aria-hidden="true" className="size-4 text-brand" />
          {day && today ? (
            <span aria-live="polite" className="truncate">
              {describeDay(day, today)}
            </span>
          ) : (
            <Skeleton className="h-4 w-36" />
          )}
        </PopoverTrigger>
        <PopoverContent
          align="center"
          sideOffset={8}
          ref={popup}
          initialFocus={() =>
            popup.current?.querySelector<HTMLElement>(
              "[data-day][tabindex='0']"
            )
          }
          aria-label="Choose a day"
          className="max-h-(--available-height) w-auto overflow-y-auto rounded-[14px] p-3.5 text-base md:text-[15px]"
        >
          {day && today && (
            <DayCalendar
              value={day}
              max={today}
              onChoose={(chosen) => {
                onChange(chosen);
                setOpen(false);
              }}
              buttonVariant="outline"
              showOutsideDays={false}
              formatters={{
                formatWeekdayName: (date) =>
                  date.toLocaleDateString("en-IN", { weekday: "short" }),
              }}
              classNames={{
                nav: "pointer-events-none absolute inset-x-0 top-0 flex w-full items-center justify-end gap-2 *:pointer-events-auto",
                month_caption: "flex h-(--cell-size) items-center pl-1.5",
                caption_label: "text-[17px] font-medium select-none",
              }}
            />
          )}
        </PopoverContent>
      </Popover>

      <Button
        variant="outline"
        aria-label="Next day"
        disabled={!day || day === today}
        onClick={() => day && onChange(addDays(day, 1))}
        className="size-11 p-0 md:size-[42px]"
      >
        <ChevronRight className="size-[18px]" />
      </Button>
    </div>
  );
}

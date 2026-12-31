"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";

import { Button } from "@/components/ui/button";
import {
  addDays,
  dayOfMonth,
  longDay,
  monthAndYear,
  shortMonth,
  shortWeekday,
  weekday,
} from "@/lib/days";
import { cn } from "@/lib/utils";

/** How far a finger moves to pass one day, in pixels. */
const SWIPE_STEP = 56;

/**
 * Size and tint by distance from the selected day. Phones show 3 days on each
 * side and wider screens up to 6, leaving out the ones that don't fit.
 */
const cells = [
  {
    box: "flex h-[108px] w-[86px] rounded-[18px] md:h-[136px] md:w-[150px] md:rounded-[20px]",
    tint: "bg-primary",
    number: "text-[40px] md:text-[52px]",
  },
  {
    box: "flex h-[84px] w-[58px] md:h-[104px] md:w-[100px]",
    tint: "bg-chart-3",
    number: "text-[26px] md:text-[32px]",
  },
  {
    box: "flex h-[70px] w-[50px] md:hidden md:h-[94px] md:w-[92px] md:@min-[566px]:flex",
    tint: "bg-chart-3/57 md:bg-chart-3/76",
    number: "text-[21px] md:text-[28px]",
  },
  {
    box: "hidden h-[60px] w-[44px] max-md:@min-[350px]:flex md:h-[84px] md:w-[84px] md:@min-[750px]:flex",
    tint: "bg-chart-3/26 md:bg-chart-3/55",
    number: "text-lg md:text-[25px]",
  },
  {
    box: "hidden h-[76px] w-[76px] md:@min-[918px]:flex",
    tint: "bg-chart-3/38",
    number: "text-[22px]",
  },
  {
    box: "hidden h-[68px] w-[68px] md:@min-[1070px]:flex",
    tint: "bg-chart-3/24",
    number: "text-xl",
  },
  {
    box: "hidden h-[62px] w-[60px] md:@min-[1206px]:flex",
    tint: "bg-chart-3/17",
    number: "text-lg",
  },
];

const furthest = cells.length - 1;
const offsets = Array.from(
  { length: furthest * 2 + 1 },
  (_, index) => index - furthest
);

function DayCell({
  day,
  distance,
  isToday,
  booked,
  onSelect,
}: {
  day: string;
  distance: number;
  isToday: boolean;
  booked: boolean | undefined;
  onSelect: () => void;
}) {
  const selected = distance === 0;
  const empty = booked === false;
  const cell = cells[distance];

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={[
        longDay(day),
        isToday && "today",
        empty && "no bookings",
        booked && "has bookings",
      ]
        .filter(Boolean)
        .join(", ")}
      onClick={onSelect}
      className={cn(
        "shrink-0 flex-col items-center justify-center gap-px rounded-[13px] whitespace-nowrap select-none hover:inset-ring-2 hover:inset-ring-chart-2 focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-ring/45 md:gap-0.5 md:rounded-[14px]",
        cell.box,
        empty && !selected ? "bg-stripes" : cell.tint,
        selected
          ? "text-primary-foreground"
          : isToday
            ? "text-brand"
            : empty && "text-muted-foreground"
      )}
    >
      <span
        className={cn(
          "text-[13px] leading-[17px] md:leading-[18px]",
          selected && "md:text-base md:leading-[18px]"
        )}
      >
        <span className="md:hidden">{shortWeekday(day)}</span>
        <span className="max-md:hidden">
          {selected ? weekday(day) : shortWeekday(day)}
          {!selected && dayOfMonth(day) === "1" && `, ${shortMonth(day)}`}
        </span>
      </span>
      <span
        className={cn(
          cell.number,
          // After the size, which would otherwise reset it
          "leading-[1.1] font-medium tracking-[-0.02em] md:leading-[1.1]"
        )}
      >
        {dayOfMonth(day)}
      </span>
      {(isToday || (selected && empty)) && (
        <span
          className={cn(
            "text-xs leading-4 md:text-[13px] md:leading-[18px]",
            selected && "text-chart-3",
            !isToday && "max-md:hidden"
          )}
        >
          {isToday ? "Today" : "No bookings"}
        </span>
      )}
    </button>
  );
}

/**
 * Picks a day. The selected day is large in the centre and the days around it
 * get smaller. Days are YYYY-MM-DD.
 *
 * The arrows move one day on desktop and one week on phones, where the dial can
 * also be swiped. It fills the width it is given, so on phones it should not be
 * inside side padding.
 */
export function DayDial({
  value,
  today,
  hasBookings,
  onChange,
  className,
}: {
  value: string;
  today: string;
  /** Return undefined while it isn't known. Days without bookings are striped. */
  hasBookings?: (day: string) => boolean | undefined;
  onChange: (day: string) => void;
  className?: string;
}) {
  const swipeStart = useRef<number | null>(null);

  const move = (count: number) => onChange(addDays(value, count));

  function endSwipe(x: number) {
    if (swipeStart.current === null) return;

    const days = Math.round((swipeStart.current - x) / SWIPE_STEP);
    swipeStart.current = null;
    if (days) move(days);
  }

  return (
    <section
      aria-label="Choose a day"
      className={cn("flex flex-col gap-1.5", className)}
    >
      <div className="flex items-center gap-1 px-1.5 md:hidden">
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label="Previous week"
          onClick={() => move(-7)}
        >
          <ChevronLeft className="size-[18px]" />
        </Button>
        <p className="flex-1 text-center text-sm leading-5 font-medium">
          {monthAndYear(value)}
        </p>
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label="Next week"
          onClick={() => move(7)}
        >
          <ChevronRight className="size-[18px]" />
        </Button>
      </div>

      <div className="flex items-center gap-2.5">
        <Button
          variant="outline"
          size="icon-lg"
          aria-label="Previous day"
          className="max-md:hidden"
          onClick={() => move(-1)}
        >
          <ChevronLeft className="size-[18px]" />
        </Button>

        <div
          onTouchStart={(event) => {
            swipeStart.current =
              event.touches.length === 1 ? event.touches[0].clientX : null;
          }}
          onTouchEnd={(event) => endSwipe(event.changedTouches[0].clientX)}
          onTouchCancel={() => {
            swipeStart.current = null;
          }}
          className="@container flex h-[112px] min-w-0 flex-1 touch-pan-y items-center justify-center gap-1 overflow-x-clip md:h-[140px] md:gap-2"
        >
          {offsets.map((offset) => {
            const day = addDays(value, offset);

            return (
              <DayCell
                key={day}
                day={day}
                distance={Math.abs(offset)}
                isToday={day === today}
                booked={hasBookings?.(day)}
                onSelect={() => onChange(day)}
              />
            );
          })}
        </div>

        <Button
          variant="outline"
          size="icon-lg"
          aria-label="Next day"
          className="max-md:hidden"
          onClick={() => move(1)}
        >
          <ChevronRight className="size-[18px]" />
        </Button>
      </div>
    </section>
  );
}

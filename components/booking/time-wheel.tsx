"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { formatTime, fromMinutes, toMinutes } from "@/lib/times";
import { cn } from "@/lib/utils";

/** Height of one row, in pixels. Five rows are visible. */
const ROW = 44;

/** How long a column has to stand still before its row counts as chosen. */
const SETTLE_MS = 110;

const DRAG_THRESHOLD = 5;

const hours = Array.from({ length: 12 }, (_, hour) => String(hour || 12));
const minutes = Array.from({ length: 60 }, (_, minute) =>
  String(minute).padStart(2, "0")
);
const halves = ["AM", "PM"];

/**
 * One column. A looping column repeats its rows and starts in the middle copy,
 * then quietly returns there whenever it stops, so it can turn without end.
 */
function Column({
  label,
  rows,
  copies = 1,
  index,
  valueNow,
  valueMin,
  onChange,
  onEnter,
}: {
  label: string;
  rows: string[];
  copies?: number;
  /** The chosen row. */
  index: number;
  valueNow: number;
  valueMin: number;
  onChange: (index: number) => void;
  onEnter: () => void;
}) {
  const column = useRef<HTMLDivElement>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const drag = useRef<{ y: number; top: number; moved: boolean } | null>(null);

  const home = Math.floor(copies / 2) * rows.length;

  function scrollToRow(row: number, smooth = false) {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    column.current?.scrollTo({
      top: row * ROW,
      behavior: smooth && !calm ? "smooth" : "instant",
    });
  }

  // Follow the value when it changes from outside, such as by typing
  useLayoutEffect(() => {
    const element = column.current;
    if (!element) return;

    const shown = Math.round(element.scrollTop / ROW);
    if (shown < home || shown % rows.length !== index) {
      element.scrollTo({ top: (home + index) * ROW, behavior: "instant" });
    }
  }, [home, index, rows.length]);

  useEffect(() => () => clearTimeout(settleTimer.current), []);

  function settle() {
    const element = column.current;
    if (!element || drag.current?.moved) return;

    const row = Math.round(element.scrollTop / ROW);
    const chosen = row % rows.length;

    element.style.scrollSnapType = "";
    if (row !== home + chosen) scrollToRow(home + chosen);
    if (chosen !== index) onChange(chosen);
  }

  function handleScroll() {
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(settle, SETTLE_MS);
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Enter") {
      event.preventDefault();
      onEnter();
      return;
    }

    const steps = { ArrowDown: 1, ArrowUp: -1, PageDown: 5, PageUp: -5 }[
      event.key
    ];
    if (!steps) return;

    event.preventDefault();
    const next = index + steps;
    onChange(
      copies > 1
        ? (next + rows.length) % rows.length
        : Math.min(Math.max(next, 0), rows.length - 1)
    );
  }

  // Touch scrolls by itself. A mouse has to be able to drag as well
  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    drag.current = {
      y: event.clientY,
      top: event.currentTarget.scrollTop,
      moved: false,
    };
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;

    const distance = event.clientY - drag.current.y;
    if (!drag.current.moved) {
      if (Math.abs(distance) < DRAG_THRESHOLD) return;
      drag.current.moved = true;
      // Also keeps the release from counting as a click on a row
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.style.scrollSnapType = "none";
    }
    event.currentTarget.scrollTop = drag.current.top - distance;
  }

  function endDrag() {
    const moved = drag.current?.moved;
    drag.current = null;
    if (!moved || !column.current) return;

    scrollToRow(Math.round(column.current.scrollTop / ROW), true);
    handleScroll();
  }

  return (
    <div
      ref={column}
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuenow={valueNow}
      aria-valuemin={valueMin}
      aria-valuemax={valueMin + rows.length - 1}
      aria-valuetext={rows[index]}
      onScroll={handleScroll}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      className="no-scrollbar relative h-[220px] cursor-grab snap-y snap-mandatory overflow-y-auto overscroll-contain rounded-[12px] mask-[linear-gradient(transparent,black_38%,black_62%,transparent)] py-[88px] select-none focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring/45 active:cursor-grabbing"
    >
      {Array.from({ length: rows.length * copies }, (_, row) => (
        <div
          key={row}
          aria-hidden="true"
          onClick={() => scrollToRow(row, true)}
          className="h-11 snap-center text-center text-[23px] leading-[44px] tabular-nums"
        >
          {rows[row % rows.length]}
        </div>
      ))}
    </div>
  );
}

/**
 * Hour, minute and AM/PM columns, like a phone alarm. They can be swiped,
 * scrolled, dragged with a mouse, clicked, or moved with the arrow keys.
 */
export function TimeWheel({
  value,
  onChange,
  onSet,
  className,
}: {
  /** HH:mm */
  value: string;
  /** Called whenever a column stops on another row. */
  onChange: (time: string) => void;
  /** Called by the button, and by Enter in a column. */
  onSet: () => void;
  className?: string;
}) {
  const time = toMinutes(value);
  const hour = Math.floor(time / 60);
  const minute = time % 60;
  const isPm = hour >= 12;

  // Two columns can stop one after the other before React renders again
  const latest = useRef(time);
  useLayoutEffect(() => {
    latest.current = time;
  }, [time]);

  function change(part: { hour?: number; minute?: number; half?: number }) {
    const current = latest.current;
    const currentHour = Math.floor(current / 60);

    const next =
      ((part.hour ?? currentHour % 12) +
        (part.half ?? Math.floor(currentHour / 12)) * 12) *
        60 +
      (part.minute ?? current % 60);

    latest.current = next;
    onChange(fromMinutes(next));
  }

  return (
    <div
      role="group"
      aria-label="Set the time"
      // Turning a column must not drag the phone sheet it is in
      data-base-ui-swipe-ignore=""
      className={cn("flex flex-col gap-2.5", className)}
    >
      <div className="relative grid grid-cols-3 gap-1">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-[88px] h-11 rounded-[12px] bg-accent"
        />
        <span
          aria-hidden="true"
          className="absolute top-[88px] left-[calc((100%-8px)/3-1px)] z-1 text-2xl leading-10 text-brand"
        >
          :
        </span>
        <Column
          label="Hour"
          rows={hours}
          copies={9}
          index={hour % 12}
          valueNow={hour % 12 || 12}
          valueMin={1}
          onChange={(next) => change({ hour: next })}
          onEnter={onSet}
        />
        <Column
          label="Minute"
          rows={minutes}
          copies={5}
          index={minute}
          valueNow={minute}
          valueMin={0}
          onChange={(next) => change({ minute: next })}
          onEnter={onSet}
        />
        <Column
          label="AM or PM"
          rows={halves}
          index={isPm ? 1 : 0}
          valueNow={isPm ? 1 : 0}
          valueMin={0}
          onChange={(next) => change({ half: next })}
          onEnter={onSet}
        />
      </div>

      <Button
        size="lg"
        className="max-md:text-base max-md:leading-5"
        onClick={onSet}
      >
        Set {formatTime(value)}
      </Button>
    </div>
  );
}

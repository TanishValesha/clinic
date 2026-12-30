"use client";

import { Clock } from "lucide-react";
import { useRef, useState } from "react";

import { TimeWheel } from "@/components/booking/time-wheel";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";
import { formatTime, isTime, parseTime } from "@/lib/times";

/** A time that can be set with the wheel, or typed on desktop. */
export function TimeField({
  value,
  onChange,
  onBlur,
  suggest,
  ...inputProps
}: Omit<
  React.ComponentProps<typeof Input>,
  "value" | "onChange" | "onBlur"
> & {
  /** HH:mm, or what was typed if it can't be read as a time. */
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  /** Where the wheel starts while no time is chosen, as HH:mm. */
  suggest: () => string;
}) {
  const isPhone = useIsMobile();
  const field = useRef<HTMLDivElement>(null);
  const wheel = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [start, setStart] = useState("10:00");
  // What is being typed, until the field is left
  const [text, setText] = useState<string | null>(null);

  const chosen = isTime(value);
  const wheelTime = chosen ? value : start;

  function openWheel() {
    if (open) return;
    setStart(suggest());
    setOpen(true);
  }

  function setTime(time: string) {
    setText(null);
    onChange(time);
  }

  const focusField = () => field.current?.querySelector("input")?.focus();
  const focusWheel = () =>
    wheel.current?.querySelector<HTMLElement>("[role=spinbutton]")?.focus();

  function commit() {
    setTime(wheelTime);
    setOpen(false);
    focusField();
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      openWheel();
      // The wheel is only on the page after opening
      requestAnimationFrame(() => requestAnimationFrame(focusWheel));
    } else if (event.key === "Tab" && !event.shiftKey && open) {
      event.preventDefault();
      focusWheel();
    } else if (event.key === "Enter") {
      // Confirms the time. It must never send the form
      event.preventDefault();
      if (open && text === null) commit();
      else {
        setText(null);
        setOpen(false);
      }
    } else if (event.key === " " && isPhone) {
      event.preventDefault();
      openWheel();
    }
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next, details) => {
        // The field belongs to the wheel, so using it doesn't close the wheel
        const event = details.event as Event & { relatedTarget?: unknown };
        const isField = (target: unknown) =>
          target instanceof Node && field.current?.contains(target);

        if (!next && (isField(event.target) || isField(event.relatedTarget))) {
          if (details.reason !== "escape-key") {
            details.cancel();
            return;
          }
        }
        setOpen(next);
      }}
    >
      <div ref={field} className="relative">
        <Clock
          aria-hidden="true"
          className="pointer-events-none absolute top-3.5 left-[13px] size-4 text-muted-foreground"
        />
        <Input
          {...inputProps}
          type="text"
          autoComplete="off"
          readOnly={isPhone}
          aria-haspopup="dialog"
          aria-expanded={open}
          placeholder={isPhone ? "Select a time" : "Type or select a time"}
          value={text ?? (chosen ? formatTime(value) : value)}
          onChange={(event) => {
            setText(event.target.value);
            onChange(parseTime(event.target.value) ?? event.target.value.trim());
          }}
          onBlur={() => {
            setText(null);
            onBlur();
          }}
          onClick={openWheel}
          onKeyDown={handleKeyDown}
          className="pl-[38px] tabular-nums"
        />
      </div>

      <PopoverContent
        ref={wheel}
        anchor={field}
        align="end"
        sideOffset={6}
        initialFocus={false}
        finalFocus={false}
        aria-label="Set the time"
        className="w-80 max-w-(--available-width) text-base leading-5 md:text-[15px]"
      >
        <TimeWheel value={wheelTime} onChange={setTime} onSet={commit} />
      </PopoverContent>
    </Popover>
  );
}

"use client";

import { Ban, Clock, Check, type LucideIcon, Plus, X } from "lucide-react";
import { useLayoutEffect, useRef } from "react";

import { cn } from "@/lib/utils";

type PointKind = "completed" | "missed" | "cancelled" | "booked";

export interface PathPoint {
  id: string;
  kind: PointKind;
  /** Under the point, such as "25 Jul". */
  label: string;
  /** Under the label, to tell apart points on the same day. */
  time?: string;
  /** Read out for the point, and shown when hovering it. */
  description: string;
}

/** Half the size of a point, which is where the line passes through it. */
const POINT_RADIUS = 22;
/** The path is this many units wide, however wide it is on the screen. */
const PATH_WIDTH = 1000;
const PATH_HEIGHT = 122;
/** Added when points have a time under them. */
const TIME_HEIGHT = 16;

/** Decoration only: the height of a point means nothing. */
const topOf = (index: number) =>
  Math.round(24 + 22 * Math.sin(index * 1.15 + 0.6));

/** A curve through the middle of the points, from one to another. */
function curve(from: number, to: number, total: number) {
  const x = (index: number) => ((index + 0.5) / total) * PATH_WIDTH;
  const y = (index: number) => topOf(index) + POINT_RADIUS;

  let path = `M${x(from)} ${y(from)}`;
  for (let index = from + 1; index <= to; index++) {
    const middle = (x(index - 1) + x(index)) / 2;
    path += `C${middle} ${y(index - 1)} ${middle} ${y(index)} ${x(index)} ${y(index)}`;
  }
  return path;
}

const pointStyle =
  "relative flex size-11 items-center justify-center rounded-full focus-visible:outline-3 focus-visible:outline-offset-[7px] focus-visible:outline-ring/45";

function Point({
  index,
  total,
  label,
  time,
  labelStyle,
  children,
}: {
  index: number;
  total: number;
  label: string;
  time?: string;
  labelStyle: string;
  children: React.ReactNode;
}) {
  return (
    <li
      className="absolute -ml-9 flex w-18 flex-col items-center gap-[5px]"
      style={{ left: `${((index + 0.5) / total) * 100}%`, top: topOf(index) }}
    >
      {children}
      <span
        aria-hidden="true"
        className={cn(
          "text-center text-[13px] leading-[18px] whitespace-nowrap",
          labelStyle
        )}
      >
        {label}
        {time && (
          <span className="block text-xs leading-4 font-normal tabular-nums">
            {time}
          </span>
        )}
      </span>
    </li>
  );
}

const looks: Record<PointKind, { icon: LucideIcon; style: string }> = {
  completed: { icon: Check, style: "bg-brand text-brand-foreground" },
  missed: {
    icon: X,
    style:
      "border-2 border-visit-missed-border bg-background text-muted-foreground",
  },
  cancelled: {
    icon: Ban,
    style: "bg-status-inactive text-status-inactive-foreground",
  },
  booked: {
    icon: Clock,
    style: "border-3 border-brand bg-background text-brand",
  },
};

/**
 * A patient's appointments as points on a line, oldest first. The line is
 * dotted from the last one before the next visit. It stands on the `muted`
 * background, and scrolls sideways when there is no room.
 */
export function VisitPath({
  points,
  selectedId,
  onSelect,
  nextId,
  onBook,
  className,
}: {
  points: PathPoint[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /**
   * The next visit, which stands out and can't be selected. Without one, the
   * line leads to a button to book it.
   */
  nextId: string | null;
  /** Without it there is no point to book. */
  onBook?: () => void;
  className?: string;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const hasScrolled = useRef(false);

  const canBook = !nextId && !!onBook;
  const total = points.length + (canBook ? 1 : 0);
  const selectedIndex = points.findIndex(({ id }) => id === selectedId);
  const nextIndex = nextId
    ? points.findIndex(({ id }) => id === nextId)
    : points.length;
  const height =
    PATH_HEIGHT + (points.some(({ time }) => time) ? TIME_HEIGHT : 0);

  // Starts at the selected point, or else at the end, and then follows it
  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element) return;

    const middle =
      ((selectedIndex + 0.5) / total) *
        (element.firstElementChild as HTMLElement).offsetWidth +
      parseFloat(getComputedStyle(element).paddingLeft);

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollTo({
      left:
        selectedIndex < 0
          ? element.scrollWidth
          : middle - element.clientWidth / 2,
      behavior: hasScrolled.current && !reduced ? "smooth" : "instant",
    });
    hasScrolled.current = true;
  }, [selectedIndex, total]);

  return (
    <div
      ref={scroller}
      className={cn(
        "overflow-x-auto pt-3.5 pb-1.5 [scrollbar-color:var(--chart-2)_transparent] [scrollbar-width:thin]",
        className
      )}
    >
      <div
        className="relative animate-draw motion-reduce:animate-none"
        style={{ height, minWidth: total * 80, maxWidth: total * 150 }}
      >
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${PATH_WIDTH} ${height}`}
          preserveAspectRatio="none"
          fill="none"
          strokeLinecap="round"
          className="absolute inset-0 size-full overflow-visible"
        >
          {nextIndex > 1 && (
            <path
              d={curve(0, nextIndex - 1, total)}
              vectorEffect="non-scaling-stroke"
              className="stroke-chart-2 stroke-4"
            />
          )}
          {total > 1 && (
            <path
              d={curve(Math.max(0, nextIndex - 1), total - 1, total)}
              vectorEffect="non-scaling-stroke"
              strokeDasharray="1 9"
              className="stroke-chart-4 stroke-3"
            />
          )}
        </svg>

        <ol aria-label="Appointments, oldest first">
          {points.map(({ id, kind, label, time, description }, index) => {
            const isNext = id === nextId;
            const isSelected = id === selectedId;
            const { icon: Icon, style } = looks[kind];
            const icon = (
              <span
                aria-hidden="true"
                className={cn(
                  "relative flex size-full items-center justify-center rounded-full",
                  style
                )}
              >
                <Icon className="size-[18px]" />
              </span>
            );

            return (
              <Point
                key={id}
                index={index}
                total={total}
                label={label}
                time={time}
                labelStyle={cn(
                  "text-muted-foreground",
                  isSelected && "font-medium text-foreground",
                  isNext && "font-medium text-accent-foreground"
                )}
              >
                {isNext ? (
                  <span
                    role="img"
                    title={description}
                    aria-label={description}
                    className={pointStyle}
                  >
                    {icon}
                  </span>
                ) : (
                  <button
                    type="button"
                    title={description}
                    aria-label={description}
                    aria-pressed={isSelected}
                    onClick={() => onSelect(id)}
                    className={cn(
                      pointStyle,
                      "transition-[filter] hover:brightness-110",
                      isSelected
                        ? "ring-3 ring-chart-4 ring-offset-3 ring-offset-muted"
                        : "ring-4 ring-muted"
                    )}
                  >
                    {icon}
                  </button>
                )}
              </Point>
            );
          })}

          {canBook && (
            <Point
              index={total - 1}
              total={total}
              label="Book"
              labelStyle="font-medium text-accent-foreground"
            >
              <button
                type="button"
                aria-label="Book the next visit"
                onClick={onBook}
                className={cn(
                  pointStyle,
                  "border-2 border-dashed border-chart-4 bg-background text-brand hover:bg-secondary"
                )}
              >
                <Plus className="size-[18px]" />
              </button>
            </Point>
          )}
        </ol>
      </div>
    </div>
  );
}

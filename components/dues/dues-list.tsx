import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";

import { VisitBreakdown } from "@/components/dues/visit-breakdown";
import { ArchivedTag } from "@/components/patients/archived-tag";
import { PatientAvatar } from "@/components/patients/patient-avatar";
import { WhatsAppButton } from "@/components/patients/whatsapp-button";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { profileFromDues } from "@/lib/back-links";
import type { Due } from "@/lib/dues";
import { formatRupees } from "@/lib/patients";
import { cn } from "@/lib/utils";

/**
 * Phones have the buttons below the text. Wider screens have them at the end, and
 * the visits get a column of their own when there is room.
 */
const rowStyle =
  "relative grid grid-cols-[40px_minmax(0,1fr)_auto] gap-x-3 border-b px-4 py-3.5 md:min-h-16 md:grid-cols-[36px_minmax(0,1fr)_120px_252px_18px] md:items-center md:border-row-border md:px-3 md:py-[9px] lg:grid-cols-[36px_minmax(0,1.15fr)_minmax(0,1.25fr)_120px_252px_18px]";

const avatarPlace = "row-span-2 md:max-lg:row-span-2 lg:row-span-1";
const visitsPlace =
  "col-start-2 col-end-4 row-start-2 md:col-end-3 lg:col-start-3 lg:col-end-4 lg:row-start-1";
const amountPlace =
  "col-start-3 row-start-1 md:row-span-2 lg:col-start-4 lg:row-span-1";
const buttonsPlace =
  "grid grid-cols-2 gap-2 md:grid-cols-[144px_96px] md:gap-3 col-start-2 col-end-4 row-start-3 mt-[11px] md:col-start-4 md:col-end-5 md:row-span-2 md:row-start-1 md:mt-0 lg:col-start-5 lg:col-end-6 lg:row-span-1";
const arrowPlace =
  "max-md:hidden md:col-start-5 md:row-span-2 md:row-start-1 lg:col-start-6 lg:row-span-1";

/** Filled, which the lucide arrows are not. */
const SolidArrow = ({ className }: { className?: string }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 10 6"
    className={cn("h-1.5 w-2.5 fill-current", className)}
  >
    <path d="M1 0h8a.8.8 0 0 1 .6 1.3l-4 4.4a.8.8 0 0 1-1.2 0l-4-4.4A.8.8 0 0 1 1 0z" />
  </svg>
);

function DueRow({ due, onCollect }: { due: Due; onCollect: () => void }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <li className={cn(rowStyle, "hover:bg-surface-tint/50")}>
      <PatientAvatar
        name={due.name}
        className={cn(
          avatarPlace,
          "size-10 rounded-[12px] text-[13px] text-body-soft md:size-9 md:rounded-lg md:text-xs"
        )}
      />
      <p className="min-w-0 font-medium wrap-anywhere max-md:text-base max-md:leading-[21px]">
        {/* Covers the whole row, except for the buttons and the visits */}
        <Link
          href={profileFromDues(due.id)}
          className="outline-hidden after:absolute after:inset-0 focus-visible:after:rounded-[12px] focus-visible:after:outline-3 focus-visible:after:-outline-offset-3 focus-visible:after:outline-ring/45"
        >
          {due.name}
        </Link>
        {due.isArchived && <ArchivedTag />}
      </p>
      <p className={cn(visitsPlace, "max-md:mt-0.5")}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen(!open)}
          className="relative z-1 inline-flex items-center gap-1.5 rounded-md font-medium text-brand outline-hidden after:absolute after:-inset-x-2 after:-top-2.5 after:-bottom-3 hover:underline focus-visible:outline-3 focus-visible:outline-ring/45 max-md:text-sm max-md:leading-[19px]"
        >
          {open ? "Hide breakdown" : "View breakdown"}
          <span className="sr-only"> for {due.name}</span>
          <SolidArrow className={cn(open && "rotate-180")} />
        </button>
      </p>
      <p
        className={cn(
          amountPlace,
          "text-right text-base leading-[21px] font-medium whitespace-nowrap md:pr-2 md:leading-5"
        )}
      >
        {formatRupees(due.balanceDue)}
      </p>
      {/* Above the link, so that they don't open the row */}
      <div className={cn(buttonsPlace, "relative z-1")}>
        <WhatsAppButton
          patient={due}
          unavailable="Sending dues on WhatsApp"
          className="min-w-0 px-1 max-[359px]:disabled:[&_svg]:hidden md:h-10"
        />
        <Button
          variant="outline"
          aria-label={`Collect ${formatRupees(due.balanceDue)} from ${due.name}`}
          onClick={onCollect}
          className="min-w-0 border-timeline-completed font-medium text-brand hover:text-brand max-md:h-11"
        >
          Collect
        </Button>
      </div>
      <ChevronRight
        aria-hidden="true"
        className={cn(arrowPlace, "size-[18px] text-muted-foreground")}
      />
      {open && (
        <div
          id={panelId}
          className="relative z-1 col-start-1 -col-end-1 row-start-4 mt-3 md:row-start-3 lg:row-start-2 rounded-[12px] bg-surface-tint px-3.5 py-1 md:mb-1.5 md:ml-12"
        >
          <VisitBreakdown due={due} />
        </div>
      )}
    </li>
  );
}

export function DuesList({
  dues,
  onCollect,
}: {
  dues: Due[];
  onCollect: (due: Due) => void;
}) {
  return (
    <ul className="tabular-nums">
      {dues.map((due) => (
        <DueRow key={due.id} due={due} onCollect={() => onCollect(due)} />
      ))}
    </ul>
  );
}

export function LoadingDues() {
  return (
    <div role="status" aria-label="Loading dues">
      {Array.from({ length: 6 }, (_, row) => (
        <div key={row} className={rowStyle}>
          <Skeleton className={cn(avatarPlace, "size-10 md:size-9")} />
          <Skeleton className="my-[3px] h-3.5 w-[130px]" />
          <Skeleton className={cn(visitsPlace, "my-1 h-3.5 w-[125px]")} />
          <Skeleton className={cn(amountPlace, "my-[3px] h-3.5 w-[76px]")} />
          <div className={buttonsPlace}>
            <Skeleton className="h-11 rounded-lg md:h-10" />
            <Skeleton className="h-11 rounded-lg md:h-10" />
          </div>
        </div>
      ))}
    </div>
  );
}

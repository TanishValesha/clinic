"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { SearchPicker } from "@/components/booking/search-picker";
import { Button } from "@/components/ui/button";
import { formatRupees } from "@/lib/patients";
import { fetchTreatments, type Treatment } from "@/lib/treatments";
import { cn } from "@/lib/utils";
import type { BookingTreatment } from "@/lib/validations/booking-form.schema";

const formatPrice = (price: string | null) =>
  price === null ? "No price" : formatRupees(Number(price));

/** Never a sum that leaves out a treatment without a price. */
const formatTotal = (treatments: BookingTreatment[]) =>
  treatments.some(({ price }) => price === null)
    ? "Price missing"
    : formatRupees(
        treatments.reduce((sum, { price }) => sum + Number(price), 0)
      );

function useTreatments() {
  const [treatments, setTreatments] = useState<Treatment[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    fetchTreatments(controller.signal).then(
      (loaded) => {
        if (!controller.signal.aborted) setTreatments(loaded);
      },
      () => {
        if (!controller.signal.aborted) setFailed(true);
      }
    );

    return () => controller.abort();
  }, []);

  return { treatments, failed };
}

/** Treatments with their prices and total. Without `onRemove` it is read-only. */
export function TreatmentList({
  treatments,
  onRemove,
}: {
  treatments: BookingTreatment[];
  onRemove?: (id: string) => void;
}) {
  return (
    <div className="overflow-hidden rounded-[12px] border">
      <ul aria-label="Selected treatments">
        {treatments.map(({ id, name, price }) => (
          <li
            key={id}
            className={cn(
              "flex min-h-[53px] items-center gap-2 border-b py-0.5 pr-1 pl-3.5",
              !onRemove && "pr-3.5"
            )}
          >
            <span className="min-w-0 flex-1 wrap-anywhere">{name}</span>
            <span className="tabular-nums">{formatPrice(price)}</span>
            {onRemove && (
              <Button
                variant="ghost"
                size="icon-lg"
                aria-label={`Remove ${name}`}
                className="text-muted-foreground"
                onClick={() => onRemove(id)}
              >
                <X />
              </Button>
            )}
          </li>
        ))}
      </ul>
      <p
        aria-live="polite"
        className={cn(
          "flex min-h-12 items-center justify-between bg-surface-tint/80 pr-14 pl-3.5 font-medium",
          !onRemove && "pr-3.5"
        )}
      >
        Total
        <span className="text-lg leading-6 tabular-nums">
          {formatTotal(treatments)}
        </span>
      </p>
    </div>
  );
}

/** Adds treatments from a search box, and lists them with their total. */
export function TreatmentPicker({
  id,
  value,
  onChange,
  side = "top",
  className,
}: {
  id: string;
  value: BookingTreatment[];
  onChange: (treatments: BookingTreatment[]) => void;
  /** Where the list of matches opens. */
  side?: "top" | "bottom";
  className?: string;
}) {
  const [query, setQuery] = useState("");
  const { treatments, failed } = useTreatments();
  const picker = useRef<HTMLDivElement>(null);

  const text = query.trim().toLowerCase();
  const found = (treatments ?? []).filter(({ name }) =>
    name.toLowerCase().includes(text)
  );
  const isAdded = ({ id: treatmentId }: Treatment) =>
    value.some((treatment) => treatment.id === treatmentId);

  let message = text
    ? `No treatment matches “${query.trim()}”`
    : "No treatments yet";
  if (!treatments) message = "Loading treatments…";
  if (failed) message = "Treatments couldn’t be loaded";

  function add({ id: treatmentId, name, price }: Treatment) {
    onChange([...value, { id: treatmentId, name, price }]);
    setQuery("");
    // The list grows below the search box, out of sight on small screens
    requestAnimationFrame(() =>
      picker.current?.scrollIntoView({ block: "nearest" })
    );
  }

  function remove(treatmentId: string) {
    onChange(value.filter((treatment) => treatment.id !== treatmentId));
    document.getElementById(id)?.focus();
  }

  return (
    <div ref={picker} className={cn("flex scroll-mb-[18px] flex-col gap-4", className)}>
      <SearchPicker
        id={id}
        items={found}
        query={query}
        onQueryChange={setQuery}
        onPick={add}
        isDisabled={isAdded}
        message={message}
        listLabel="Treatments"
        placeholder="Search treatments"
        side={side}
        itemClassName="min-h-[46px] justify-between gap-4 px-3 py-1.5"
        renderItem={(treatment) => (
          <>
            <span className="min-w-0 wrap-anywhere">{treatment.name}</span>
            <span className="shrink-0 tabular-nums">
              {isAdded(treatment) ? "Added" : formatPrice(treatment.price)}
            </span>
          </>
        )}
      />

      {value.length > 0 && (
        <TreatmentList treatments={value} onRemove={remove} />
      )}
    </div>
  );
}

"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { SearchPicker } from "@/components/booking/search-picker";
import { Button } from "@/components/ui/button";
import { formatRupees } from "@/lib/patients";
import { fetchTreatments, type Treatment } from "@/lib/treatments";
import type { BookingTreatment } from "@/lib/validations/booking-form.schema";

const formatPrice = (price: string) => formatRupees(Number(price));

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

/** Adds treatments from a search box, and lists them with their total. */
export function TreatmentPicker({
  id,
  value,
  onChange,
}: {
  id: string;
  value: BookingTreatment[];
  onChange: (treatments: BookingTreatment[]) => void;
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
      picker.current?.scrollIntoView({ block: "end" })
    );
  }

  function remove(treatmentId: string) {
    onChange(value.filter((treatment) => treatment.id !== treatmentId));
    document.getElementById(id)?.focus();
  }

  return (
    <div ref={picker} className="flex scroll-mb-[18px] flex-col gap-4">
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
        side="top"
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
        <div className="overflow-hidden rounded-[12px] border">
          <ul aria-label="Selected treatments">
            {value.map((treatment) => (
              <li
                key={treatment.id}
                className="flex min-h-[53px] items-center gap-2 border-b py-0.5 pr-1 pl-3.5"
              >
                <span className="min-w-0 flex-1 wrap-anywhere">
                  {treatment.name}
                </span>
                <span className="tabular-nums">
                  {formatPrice(treatment.price)}
                </span>
                <Button
                  variant="ghost"
                  size="icon-lg"
                  aria-label={`Remove ${treatment.name}`}
                  className="text-muted-foreground"
                  onClick={() => remove(treatment.id)}
                >
                  <X />
                </Button>
              </li>
            ))}
          </ul>
          <p
            aria-live="polite"
            className="flex min-h-12 items-center justify-between bg-surface-tint/80 pr-14 pl-3.5 font-medium"
          >
            Total
            <span className="text-lg leading-6 tabular-nums">
              {formatRupees(
                value.reduce((sum, { price }) => sum + Number(price), 0)
              )}
            </span>
          </p>
        </div>
      )}
    </div>
  );
}

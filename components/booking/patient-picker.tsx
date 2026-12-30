"use client";

import { useEffect, useState } from "react";

import { SearchPicker } from "@/components/booking/search-picker";
import { PatientAvatar } from "@/components/patients/patient-avatar";
import { Button } from "@/components/ui/button";
import { fetchPatients, formatPhone } from "@/lib/patients";
import type { BookingPatient } from "@/lib/validations/booking-form.schema";

const SEARCH_DELAY_MS = 250;

function matches({ name, phone }: BookingPatient, query: string) {
  const digits = query.replace(/^\+91/, "").replace(/[\s-]/g, "");

  return (
    name.toLowerCase().includes(query.toLowerCase()) ||
    (/^\d+$/.test(digits) && phone.includes(digits))
  );
}

function usePatientSearch(search: string) {
  const [result, setResult] = useState<{
    search: string;
    rows: BookingPatient[];
    failed: boolean;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(
      () => {
        fetchPatients(
          { tab: "all", search, page: 1, sort: null },
          controller.signal
        ).then(
          ({ rows }) => {
            if (controller.signal.aborted) return;
            setResult({ search, rows, failed: false });
          },
          () => {
            if (controller.signal.aborted) return;
            setResult({ search, rows: [], failed: true });
          }
        );
      },
      search ? SEARCH_DELAY_MS : 0
    );

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  const loading = result?.search !== search;
  const rows = result?.rows ?? [];

  return {
    // While loading, keep only the patients that also match the new search, so
    // that Enter can never pick somebody who doesn't
    patients: loading ? rows.filter((row) => matches(row, search)) : rows,
    loading,
    failed: !loading && result.failed,
  };
}

function PatientSearch({
  onPick,
  ...inputProps
}: React.ComponentProps<"input"> & {
  onPick: (patient: BookingPatient) => void;
}) {
  const [query, setQuery] = useState("");
  const { patients, loading, failed } = usePatientSearch(query.trim());

  let message = query.trim()
    ? `No patient matches “${query.trim()}”`
    : "No patients yet";
  if (loading) message = "Searching…";
  if (failed) message = "Patients couldn’t be loaded. Try typing again";

  return (
    <SearchPicker
      {...inputProps}
      items={patients}
      query={query}
      onQueryChange={setQuery}
      onPick={({ id, name, phone }) => onPick({ id, name, phone })}
      message={message}
      listLabel="Patients"
      placeholder="Search by name or phone number"
      itemClassName="min-h-[54px] gap-3 px-2.5 py-1.5"
      renderItem={(patient) => (
        <>
          <PatientAvatar
            name={patient.name}
            className="size-9 rounded-lg text-xs text-body-soft"
          />
          <span className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-4">
            <span className="min-w-0 font-medium wrap-anywhere">
              {patient.name}
            </span>
            <span className="text-muted-foreground tabular-nums">
              {formatPhone(patient.phone)}
            </span>
          </span>
        </>
      )}
    />
  );
}

/** Searches for a patient, then shows who was chosen. */
export function PatientPicker({
  value,
  onChange,
  ...inputProps
}: Omit<React.ComponentProps<"input">, "value" | "onChange"> & {
  value: BookingPatient | null;
  onChange: (patient: BookingPatient | null) => void;
}) {
  if (!value) return <PatientSearch {...inputProps} onPick={onChange} />;

  return (
    <div className="flex min-h-[60px] items-center gap-3 rounded-[12px] border border-chart-2/70 bg-surface-tint/80 py-[9px] pr-[9px] pl-3">
      <PatientAvatar
        name={value.name}
        className="size-9 rounded-lg text-xs text-body-soft"
      />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-medium wrap-anywhere">{value.name}</span>
        <span className="text-sm leading-5 text-muted-foreground tabular-nums">
          {formatPhone(value.phone)}
        </span>
      </span>
      <Button
        variant="outline"
        aria-label={`Change patient, ${value.name} is chosen`}
        className="text-brand hover:text-brand max-md:relative max-md:text-base max-md:leading-5 max-md:after:absolute max-md:after:-inset-0.5"
        onClick={() => onChange(null)}
      >
        Change
      </Button>
    </div>
  );
}

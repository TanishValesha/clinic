"use client";

import { Plus, Search, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/layout/logo";
import { PageFrame } from "@/components/layout/page-frame";
import { PageIcon } from "@/components/layout/page-icon";
import { AddPatientWindow } from "@/components/patients/add-patient-window";
import {
  PatientPhoneList,
  PatientTable,
} from "@/components/patients/patient-list";
import { RecordPaymentWindow } from "@/components/payments/record-payment-window";
import { usePatients } from "@/components/patients/use-patients";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useLoad } from "@/hooks/use-load";
import { notAvailable } from "@/lib/not-available";
import {
  PATIENTS_PER_PAGE,
  type PatientQuery,
  type PatientRow,
  type PatientSort,
  type PatientTab,
} from "@/lib/patients";
import { fetchActiveDuesCount } from "@/lib/payments";
import { cn } from "@/lib/utils";

const firstPage: PatientQuery = {
  tab: "all",
  search: "",
  page: 1,
  sort: null,
};

function Message({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-[72px] text-center md:py-14">
      <p className="font-medium">{title}</p>
      {action && (
        <Button
          variant="outline"
          className="max-md:h-11"
          onClick={onAction}
        >
          {action}
        </Button>
      )}
    </div>
  );
}

function LoadingRows() {
  return (
    <div role="status" aria-label="Loading patients" className="px-4 md:px-0">
      {Array.from({ length: 7 }, (_, row) => (
        <div
          key={row}
          className="flex h-[70px] items-center gap-3 border-b border-row-border md:h-[60px] md:px-3"
        >
          <Skeleton className="size-10 rounded-[12px] md:size-9" />
          <Skeleton className="h-4 w-40" />
        </div>
      ))}
    </div>
  );
}

export function PatientsScreen() {
  const [query, setQuery] = useState(firstPage);
  const [searchText, setSearchText] = useState("");
  const [adding, setAdding] = useState(false);
  // Kept after closing, so that the window can close with its animation
  const [payer, setPayer] = useState<{ patient: PatientRow; opening: number }>();
  const [paying, setPaying] = useState(false);
  const { data: duesCount, retry: recountDues } = useLoad(
    "dues",
    fetchActiveDuesCount
  );
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const { patients, loading, failed, totalPatients, reload } =
    usePatients(query);

  function changeSearch(text: string) {
    setSearchText(text);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(
      () =>
        setQuery((current) => ({ ...current, search: text.trim(), page: 1 })),
      250
    );
  }

  function clearFilters() {
    clearTimeout(searchTimer.current);
    setSearchText("");
    setQuery(firstPage);
  }

  function changeSort(by: PatientSort) {
    setQuery((current) => ({
      ...current,
      page: 1,
      sort: {
        by,
        order:
          current.sort?.by === by && current.sort.order === "asc"
            ? "desc"
            : "asc",
      },
    }));
  }

  function handleAdded(patient: PatientRow) {
    clearFilters();
    reload();
    toast(`${patient.name} added`);
  }

  function collect(patient: PatientRow) {
    setPayer((last) => ({ patient, opening: (last?.opening ?? 0) + 1 }));
    setPaying(true);
  }

  const tabs: { id: PatientTab; label: string }[] = [
    {
      id: "all",
      label: totalPatients === null ? "All" : `All ${totalPatients}`,
    },
    {
      id: "dues",
      label: duesCount === null ? "Pending dues" : `Pending dues ${duesCount}`,
    },
    { id: "optedOut", label: "Opted out" },
  ];

  const rows = patients?.rows ?? [];
  const total = patients?.total ?? 0;
  const start = (query.page - 1) * PATIENTS_PER_PAGE;
  const hasNext = start + rows.length < total;

  let list: React.ReactNode;
  if (failed) {
    list = (
      <Message
        title="Patients couldn’t be loaded"
        action="Try again"
        onAction={reload}
      />
    );
  } else if (!patients) {
    list = <LoadingRows />;
  } else if (rows.length === 0 && !loading) {
    if (query.tab === "dues" && !query.search) {
      list = <Message title="No pending dues" />;
    } else if (query.search || query.tab !== "all") {
      list = (
        <Message
          title="No patients match"
          action="Clear filters"
          onAction={clearFilters}
        />
      );
    } else {
      list = (
        <Message
          title="No patients yet"
          action="Add patient"
          onAction={() => setAdding(true)}
        />
      );
    }
  } else {
    list = (
      <div
        aria-busy={loading}
        className={cn("transition-opacity", loading && "opacity-60")}
      >
        <div className="hidden md:block">
          <PatientTable
            patients={rows}
            sort={query.sort}
            onSort={changeSort}
            onCollect={collect}
          />
        </div>
        <div className="md:hidden">
          <PatientPhoneList patients={rows} onCollect={collect} />
        </div>
      </div>
    );
  }

  return (
    <>
      <PageFrame
        action={
          <Button
            className="h-[42px] pr-[18px]"
            onClick={() => setAdding(true)}
          >
            <Plus />
            Add patient
          </Button>
        }
      >
        <div className="sticky top-0 z-10 border-b bg-muted md:contents">
          <div className="flex items-center gap-3 px-4 pt-4 md:min-h-[87px] md:justify-between md:border-b md:bg-muted md:px-7 md:pt-6 md:pb-[22px]">
            <Logo className="md:hidden" />
            <h1 className="md:flex md:items-center md:gap-3 flex-1 text-[22px] leading-[26px] font-medium tracking-[-0.02em] md:text-[32px] md:leading-[38px] md:tracking-normal">
              <PageIcon section="patients" />
              Patients
            </h1>
            <Button
              variant="outline"
              className="hidden md:flex"
              onClick={() => notAvailable("Import")}
            >
              <Upload />
              Import
            </Button>
            <Button
              size="lg"
              className="gap-1.5 pr-4 pl-3 font-medium md:hidden"
              onClick={() => setAdding(true)}
            >
              <Plus className="size-[18px]" />
              Add
            </Button>
          </div>

          <div className="flex flex-col-reverse gap-3 px-4 py-3 md:flex-row md:items-center md:px-7 md:pt-6 md:pb-4">
            <div role="group" aria-label="Show" className="flex gap-1">
              {tabs.map((tab) => (
                <Button
                  key={tab.id}
                  variant="ghost"
                  aria-pressed={query.tab === tab.id}
                  onClick={() =>
                    setQuery((current) => ({
                      ...current,
                      tab: tab.id,
                      page: 1,
                    }))
                  }
                  className="text-body-soft aria-pressed:bg-accent aria-pressed:text-accent-foreground max-md:h-11 max-md:flex-auto max-md:px-2 max-md:text-sm max-md:font-medium"
                >
                  {tab.label}
                </Button>
              ))}
            </div>

            <div className="relative flex flex-1 items-center">
              <Search
                aria-hidden="true"
                className="absolute left-3 size-[18px] text-muted-foreground md:size-4"
              />
              <Input
                type="search"
                aria-label="Search patients"
                placeholder="Search name, phone or locality"
                value={searchText}
                onChange={(event) => changeSearch(event.target.value)}
                className="border-outline-border pl-10 md:h-10 md:pl-[38px]"
              />
            </div>
          </div>
        </div>

        <section
          aria-label="Patient list"
          className="flex flex-1 flex-col md:px-7 md:pb-6"
        >
          {list}

          {!failed && rows.length > 0 && (
            <div className="mt-auto flex items-center justify-between gap-3 px-4 py-4 md:px-0 md:pb-0">
              <p
                aria-live="polite"
                className="text-muted-foreground tabular-nums"
              >
                Showing {start + 1}–{start + rows.length} of {total}
              </p>
              {total > PATIENTS_PER_PAGE && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="max-md:h-11 md:h-[38px]"
                    disabled={loading || query.page === 1}
                    onClick={() =>
                      setQuery((current) => ({
                        ...current,
                        page: current.page - 1,
                      }))
                    }
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    className="max-md:h-11 md:h-[38px]"
                    disabled={loading || !hasNext}
                    onClick={() =>
                      setQuery((current) => ({
                        ...current,
                        page: current.page + 1,
                      }))
                    }
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          )}
        </section>
      </PageFrame>

      <AddPatientWindow
        open={adding}
        onClose={() => setAdding(false)}
        onAdded={handleAdded}
      />

      {payer && (
        <RecordPaymentWindow
          key={payer.opening}
          patient={payer.patient}
          open={paying}
          onClose={() => setPaying(false)}
          onChanged={() => {
            reload();
            recountDues();
          }}
        />
      )}
    </>
  );
}

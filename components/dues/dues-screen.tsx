"use client";

import { IndianRupee, TriangleAlert, Wallet } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { DuesList, LoadingDues } from "@/components/dues/dues-list";
import { Logo } from "@/components/layout/logo";
import { PageFrame } from "@/components/layout/page-frame";
import { PageIcon } from "@/components/layout/page-icon";
import { PageMessage } from "@/components/layout/page-message";
import { RecordPaymentWindow } from "@/components/payments/record-payment-window";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLoad } from "@/hooks/use-load";
import { type Due, DUES_PER_PAGE, type DuesSort, fetchDues } from "@/lib/dues";
import { formatRupees } from "@/lib/patients";
import { cn } from "@/lib/utils";

const sorts: { id: DuesSort; label: string }[] = [
  { id: "amount", label: "Amount" },
  { id: "oldest", label: "Oldest" },
  { id: "name", label: "A–Z" },
];

export function DuesScreen() {
  const [query, setQuery] = useState<{ sort: DuesSort; page: number }>({
    sort: "amount",
    page: 1,
  });
  // Kept after closing, so that the window can close with its animation
  const [payer, setPayer] = useState<{ patient: Due; opening: number }>();
  const [paying, setPaying] = useState(false);

  const { data, latest, error, retry } = useLoad(
    `${query.sort}|${query.page}`,
    (signal) => fetchDues(query, signal)
  );
  // The last page stays in place while another one loads
  const dues = error ? null : (data ?? latest);
  const loading = !data;
  const hasDues = !!dues && dues.rows.length > 0;

  function collect(patient: Due) {
    setPayer((last) => ({ patient, opening: (last?.opening ?? 0) + 1 }));
    setPaying(true);
  }

  let list: React.ReactNode;
  if (error) {
    list = (
      <div role="alert" className="flex flex-1 flex-col">
        <PageMessage icon={TriangleAlert} title="Dues couldn’t be loaded">
          <Button
            variant="outline"
            className="border-timeline-completed font-medium text-brand hover:text-brand max-md:h-11"
            onClick={retry}
          >
            Try again
          </Button>
        </PageMessage>
      </div>
    );
  } else if (!dues) {
    list = <LoadingDues />;
  } else if (!hasDues) {
    list = <PageMessage icon={Wallet} title="No pending dues" />;
  } else {
    const { rows, page, summary } = dues;
    const start = (page - 1) * DUES_PER_PAGE;
    const goTo = (next: number) => {
      setQuery({ ...query, page: next });
      window.scrollTo(0, 0);
    };

    list = (
      <>
        <div
          aria-busy={loading}
          className={cn("transition-opacity", loading && "opacity-60")}
        >
          <DuesList dues={rows} onCollect={collect} />
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 px-4 pt-3.5 pb-[18px] md:px-3 md:pt-4 md:pb-0">
          <p aria-live="polite" className="text-muted-foreground tabular-nums">
            Showing {start + 1}–{start + rows.length} of {summary.patients}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="max-md:h-11"
              disabled={loading || page === 1}
              onClick={() => goTo(page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              className="max-md:h-11"
              disabled={loading || start + rows.length >= summary.patients}
              onClick={() => goTo(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageFrame>
        <div className="flex flex-col gap-2.5 border-b bg-muted px-4 pt-3.5 pb-2.5 max-md:sticky max-md:top-0 max-md:z-10 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-4 md:px-7 md:pt-[22px] md:pb-5">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 md:block">
            <Logo className="md:hidden" />
            <h1 className="text-[22px] leading-[26px] font-medium tracking-[-0.02em] md:flex md:items-center md:gap-3 md:text-[32px] md:leading-10 md:tracking-normal">
              <PageIcon section="dues" />
              Pending dues
            </h1>
            <Link
              href="/payments"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-11 border-timeline-completed px-3 font-medium text-brand hover:text-brand md:hidden"
              )}
            >
              <IndianRupee aria-hidden="true" className="size-4" />
              Payments
            </Link>
            {hasDues && (
              <p
                aria-live="polite"
                className="col-span-full text-muted-foreground tabular-nums md:mt-[9px] md:pl-[42px]"
              >
                <span className="text-lg leading-5 font-medium text-foreground md:text-[22px]">
                  {formatRupees(dues.summary.totalDue)}
                </span>{" "}
                across {dues.summary.patients}{" "}
                {dues.summary.patients === 1 ? "patient" : "patients"}
              </p>
            )}
            {!dues && !error && (
              <Skeleton className="col-span-full my-0.5 h-5 w-[210px] md:mt-2.5 md:ml-[42px] md:w-[270px]" />
            )}
          </div>

          {hasDues && (
            <div
              role="group"
              aria-label="Sort by"
              className="flex items-center gap-1"
            >
              <span
                aria-hidden="true"
                className="mr-1.5 text-muted-foreground max-md:hidden"
              >
                Sort
              </span>
              {sorts.map(({ id, label }) => (
                <Button
                  key={id}
                  variant="ghost"
                  aria-pressed={query.sort === id}
                  onClick={() => setQuery({ sort: id, page: 1 })}
                  className="text-body-soft aria-pressed:bg-accent aria-pressed:text-accent-foreground max-md:h-11 max-md:flex-1 max-md:font-medium"
                >
                  {label}
                </Button>
              ))}
            </div>
          )}
        </div>

        <section
          aria-label="Patients with dues"
          className="flex flex-1 flex-col md:px-4 md:pt-1.5 md:pb-[22px]"
        >
          {list}
        </section>
      </PageFrame>

      {payer && (
        <RecordPaymentWindow
          key={payer.opening}
          patient={payer.patient}
          open={paying}
          onClose={() => setPaying(false)}
          onChanged={retry}
        />
      )}
    </>
  );
}

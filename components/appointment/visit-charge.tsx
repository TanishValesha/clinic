import { useState } from "react";

import { ChargeWindow } from "@/components/appointment/charge-window";
import { LoadProblem } from "@/components/layout/load-problem";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLoad } from "@/hooks/use-load";
import type { AppointmentDetails } from "@/lib/appointments";
import { dayInIndia, shortDate } from "@/lib/days";
import { formatRupees } from "@/lib/patients";
import { type Charge, fetchAccount } from "@/lib/payments";
import { subtract } from "@/lib/rupee-input";

const rowStyle = "flex items-baseline justify-between gap-4 py-[9px]";

function ChargeDetails({ charge }: { charge: Charge }) {
  const { amount, discount, originalAmount, adjustedAt, adjustmentReason } =
    charge;

  return (
    <div className="tabular-nums">
      <dl className="divide-y border-y">
        <div className={rowStyle}>
          <dt className="min-w-0">
            Charge
            {originalAmount !== null && (
              <>
                <span className="ml-2 inline-block rounded-[6px] bg-status-arrived px-2 py-px text-xs leading-[18px] font-medium whitespace-nowrap text-status-arrived-foreground">
                  {originalAmount === 0 ? "Entered by hand" : "Changed by hand"}
                </span>
                {originalAmount > 0 && (
                  <span className="mt-0.5 block text-sm leading-5 text-muted-foreground">
                    Was {formatRupees(originalAmount)} from the treatments
                  </span>
                )}
              </>
            )}
          </dt>
          <dd className="font-medium">{formatRupees(amount)}</dd>
        </div>
        {discount > 0 && (
          <>
            <div className={rowStyle}>
              <dt>Discount</dt>
              <dd className="font-medium">−{formatRupees(discount)}</dd>
            </div>
            <div className={rowStyle}>
              <dt className="font-medium">After discount</dt>
              <dd className="font-medium">
                {formatRupees(subtract(amount, discount))}
              </dd>
            </div>
          </>
        )}
        <div className={rowStyle}>
          <dt>Paid</dt>
          <dd className="font-medium">{formatRupees(charge.paid)}</dd>
        </div>
        <div className={rowStyle}>
          <dt>Still due</dt>
          <dd className="font-medium">{formatRupees(charge.due)}</dd>
        </div>
      </dl>
      {adjustedAt && (
        <p className="mt-2.5 text-sm leading-5 wrap-anywhere text-muted-foreground">
          Changed by hand on {shortDate(dayInIndia(new Date(adjustedAt)))}
          {adjustmentReason && `. Reason: ${adjustmentReason}`}
        </p>
      )}
    </div>
  );
}

/** What a completed visit costs, and what is paid of it. */
export function VisitCharge({
  appointment,
}: {
  appointment: AppointmentDetails;
}) {
  const { id, patient } = appointment;
  const [saves, setSaves] = useState(0);
  const [editing, setEditing] = useState(false);
  // Which time the window is opened, so that it starts new
  const [opening, setOpening] = useState(0);

  // Loads from nothing after saving, so that an old amount never stays
  const { data, latest, error, retry } = useLoad(
    `${patient.id}|${saves}`,
    (signal) => fetchAccount(patient.id, signal)
  );
  const find = (account: typeof data) =>
    account?.charges.find((charge) => charge.appointmentId === id) ?? null;
  const charge = find(data);

  return (
    <section aria-label="Charge" className="flex flex-col gap-3.5">
      <div className="flex min-h-10 items-center justify-between gap-3 max-md:min-h-11">
        <h2 className="text-[17px] leading-6 font-medium">Charge</h2>
        {data && (
          <Button
            variant="outline"
            className="max-md:h-11"
            onClick={() => {
              setOpening((count) => count + 1);
              setEditing(true);
            }}
          >
            {charge ? "Change or discount" : "Add charge"}
          </Button>
        )}
      </div>

      {error ? (
        <LoadProblem text="The charge couldn’t be loaded" onRetry={retry} />
      ) : !data ? (
        <div role="status" aria-label="Loading the charge">
          <Skeleton className="h-[120px] w-full" />
        </div>
      ) : charge ? (
        <ChargeDetails charge={charge} />
      ) : (
        <p className="text-muted-foreground">
          Nothing was charged for this visit
        </p>
      )}

      {opening > 0 && (
        <ChargeWindow
          key={opening}
          appointment={appointment}
          charge={find(latest)}
          open={editing}
          onClose={() => setEditing(false)}
          onSaved={() => setSaves((count) => count + 1)}
          onOutdated={retry}
        />
      )}
    </section>
  );
}

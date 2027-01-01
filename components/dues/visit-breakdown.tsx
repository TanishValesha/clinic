import { useState } from "react";

import { LoadProblem } from "@/components/layout/load-problem";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLoad } from "@/hooks/use-load";
import { shortDate } from "@/lib/days";
import { type Due, visitsToShow } from "@/lib/dues";
import { formatRupees } from "@/lib/patients";
import {
  type Charge,
  chargeName,
  describeAdjustments,
  fetchAccount,
} from "@/lib/payments";
import { cn } from "@/lib/utils";

/** Paid visits that show at first. Someone who comes often has many. */
const PAID_AT_FIRST = 3;

/** Two columns on phones and tablets, otherwise everything on one line. */
const visitStyle =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 border-b border-row-border py-2.5 last:border-b-0 lg:grid-cols-[104px_minmax(0,1fr)_84px_190px_130px]";

function Visit({ charge }: { charge: Charge }) {
  const total = charge.paid + charge.due;
  const adjustments = describeAdjustments(charge);
  const [status, badge] =
    charge.due === 0
      ? ["Paid", "bg-status-completed text-status-completed-foreground"]
      : charge.paid > 0
        ? ["Part paid", "bg-status-arrived text-status-arrived-foreground"]
        : ["Not paid", "bg-status-inactive text-status-inactive-foreground"];

  return (
    <li className={visitStyle}>
      <span className="font-medium lg:font-normal">
        {shortDate(charge.chargeDate)}
      </span>
      <span
        className={cn(
          "text-right whitespace-nowrap lg:col-start-5",
          charge.due > 0 ? "font-medium" : "text-muted-foreground"
        )}
      >
        {charge.due > 0
          ? `${formatRupees(charge.due)} due`
          : formatRupees(total)}
      </span>
      <span className="text-muted-foreground wrap-anywhere max-lg:text-sm lg:col-start-2 lg:row-start-1 lg:text-foreground">
        {chargeName(charge)}
        {adjustments && (
          <span className="block text-sm leading-5 text-muted-foreground">
            {adjustments}
          </span>
        )}
      </span>
      <span
        className={cn(
          "justify-self-end rounded-[6px] px-2 py-px text-xs leading-[18px] font-medium whitespace-nowrap lg:col-start-3 lg:row-start-1 lg:justify-self-start",
          badge
        )}
      >
        {status}
      </span>
      {charge.due > 0 && charge.paid > 0 && (
        <span className="text-muted-foreground max-lg:col-span-2 max-lg:text-sm lg:col-start-4 lg:row-start-1 lg:text-right">
          {formatRupees(charge.paid)} of {formatRupees(total)} paid
        </span>
      )}
    </li>
  );
}

/** What is paid and what is still due for each visit of one patient. */
export function VisitBreakdown({ due }: { due: Due }) {
  const [showAll, setShowAll] = useState(false);
  // The amount changes with each payment, and then the visits do too
  const { data, latest, error, retry } = useLoad(
    `${due.id}|${due.balanceDue}`,
    (signal) => fetchAccount(due.id, signal)
  );

  if (error) {
    return <LoadProblem text="Visits couldn’t be loaded" onRetry={retry} />;
  }

  const account = data ?? latest;
  if (!account) {
    return (
      <div role="status" aria-label="Loading visits">
        {Array.from({ length: due.unpaidVisits }, (_, row) => (
          <div key={row} className="py-2.5">
            <Skeleton className="h-10 lg:h-5" />
          </div>
        ))}
      </div>
    );
  }

  const { unpaid, paid } = visitsToShow(account.charges);
  const shownPaid = showAll ? paid : paid.slice(0, PAID_AT_FIRST);
  const hidden = paid.length - shownPaid.length;

  return (
    <>
      <ul aria-label={`Visits of ${due.name}`}>
        {[...unpaid, ...shownPaid].map((charge) => (
          <Visit key={charge.id} charge={charge} />
        ))}
      </ul>
      {hidden > 0 && (
        <Button
          variant="ghost"
          className="-ml-3.5 font-medium text-brand hover:text-brand max-md:h-11"
          onClick={() => setShowAll(true)}
        >
          Show {hidden} more paid {hidden === 1 ? "visit" : "visits"}
        </Button>
      )}
    </>
  );
}

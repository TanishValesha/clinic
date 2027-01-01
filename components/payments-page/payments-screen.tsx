"use client";

import { ChevronLeft, IndianRupee, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { PageFrame } from "@/components/layout/page-frame";
import { PageIcon } from "@/components/layout/page-icon";
import { PageMessage } from "@/components/layout/page-message";
import { CancelPaymentWindow } from "@/components/payments-page/cancel-payment-window";
import { DayPicker } from "@/components/payments-page/day-picker";
import {
  DayTotals,
  LoadingTotals,
} from "@/components/payments-page/day-totals";
import {
  LoadingPayments,
  PaymentList,
} from "@/components/payments-page/payment-list";
import { Button, buttonVariants } from "@/components/ui/button";
import { useLoad } from "@/hooks/use-load";
import { useToday } from "@/hooks/use-today";
import { paymentsOn } from "@/lib/back-links";
import {
  type DayPayment,
  fetchPaymentsOfDay,
  withCancelled,
} from "@/lib/day-payments";
import { isDay } from "@/lib/days";

const brandButton =
  "border-timeline-completed font-medium text-brand hover:text-brand max-md:h-11";

/** What is received on one day. Anything that isn't a day before today is today. */
export function PaymentsView({ asked }: { asked: string | null }) {
  const today = useToday();
  // Kept after closing, so that the window can close with its animation
  const [chosen, setChosen] = useState<{
    payment: DayPayment;
    opening: number;
  }>();
  const [cancelling, setCancelling] = useState(false);

  const day = today && asked && isDay(asked) && asked < today ? asked : today;
  const { data, error, retry, update } = useLoad(day, (signal) =>
    fetchPaymentsOfDay(day!, signal)
  );

  // In the address, so that going back from a profile shows the same day
  const goTo = (next: string) =>
    window.history.replaceState(
      null,
      "",
      next === today ? "/payments" : paymentsOn(next)
    );

  let content: React.ReactNode;
  if (error) {
    content = (
      <div role="alert" className="flex flex-1 flex-col">
        <PageMessage icon={TriangleAlert} title="Payments couldn’t be loaded">
          <Button
            variant="outline"
            className={`${brandButton} px-5`}
            onClick={retry}
          >
            Try again
          </Button>
        </PageMessage>
      </div>
    );
  } else if (!data) {
    content = (
      <div role="status" aria-label="Loading payments">
        <LoadingTotals />
        <LoadingPayments />
      </div>
    );
  } else if (data.payments.length === 0) {
    content = (
      <PageMessage icon={IndianRupee} title="No payments on this day" />
    );
  } else {
    content = (
      <>
        <DayTotals summary={data.summary} />
        <PaymentList
          payments={data.payments}
          onCancel={(payment) => {
            setChosen((last) => ({
              payment,
              opening: (last?.opening ?? 0) + 1,
            }));
            setCancelling(true);
          }}
        />
      </>
    );
  }

  return (
    <>
      <PageFrame>
        <div className="flex flex-col gap-2 border-b bg-muted px-4 pt-2.5 pb-3 max-md:sticky max-md:top-0 max-md:z-10 md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-3.5 md:px-7 md:py-5">
          <div className="flex items-center gap-0.5">
            <Link
              href="/dues"
              aria-label="Back to Pending dues"
              className={buttonVariants({
                variant: "ghost",
                size: "icon-lg",
                className: "-ml-3 md:hidden",
              })}
            >
              <ChevronLeft className="size-5" />
            </Link>
            <h1 className="flex-1 text-[22px] leading-[44px] font-medium md:flex md:items-center md:gap-3 md:text-[32px] md:leading-10">
              <PageIcon section="payments" />
              Payments
            </h1>
          </div>
          <div className="md:flex md:items-center md:gap-2.5">
            {today && day !== today && (
              <Button
                variant="outline"
                // On phones it goes beside the title
                className={`${brandButton} max-md:absolute max-md:top-2.5 max-md:right-4 md:h-[42px]`}
                onClick={() => goTo(today)}
              >
                Today
              </Button>
            )}
            <DayPicker day={day} today={today} onChange={goTo} />
          </div>
        </div>
        {content}
      </PageFrame>

      {chosen && (
        <CancelPaymentWindow
          key={chosen.opening}
          payment={chosen.payment}
          open={cancelling}
          onClose={() => setCancelling(false)}
          onCancelled={(reason) => {
            // Right away, also if loading the day again fails
            update((shown) => withCancelled(shown, chosen.payment.id, reason));
            retry();
          }}
        />
      )}
    </>
  );
}

export const PaymentsScreen = () => (
  <PaymentsView asked={useSearchParams().get("date")} />
);

import { modeIcons } from "@/components/payments/payment-modes";
import { Skeleton } from "@/components/ui/skeleton";
import { modeNames, type PaymentsOfDay } from "@/lib/day-payments";
import { formatRupees } from "@/lib/patients";
import { paymentModes } from "@/lib/validations/payment.schema";
import { cn } from "@/lib/utils";

const sectionStyle =
  "border-b px-4 pt-3.5 pb-3 md:flex md:flex-wrap md:items-center md:gap-x-[30px] md:gap-y-3.5 md:px-7 md:py-[18px]";

const modesStyle =
  "-mx-2.5 mt-2 grid grid-cols-2 gap-x-1.5 gap-y-0.5 md:mx-0 md:mt-0 md:flex md:flex-wrap md:gap-x-2.5 md:border-l md:pl-4";

const modeStyle =
  "flex min-w-0 items-center justify-between gap-2 rounded-[10px] px-2.5 py-2 md:block md:min-w-[108px] md:rounded-[12px] md:py-2.5 md:pr-[18px] md:pl-3.5";

/** What was received on a day, without the cancelled payments. */
export function DayTotals({
  summary: { total, modes },
}: {
  summary: PaymentsOfDay["summary"];
}) {
  return (
    <section aria-label="Totals for the day" className={sectionStyle}>
      <div>
        <p className="text-muted-foreground">Received</p>
        <p
          aria-live="polite"
          className="text-[34px] leading-[42px] font-medium md:text-[40px] md:leading-[48px]"
        >
          {formatRupees(total)}
        </p>
      </div>
      <dl className={modesStyle}>
        {paymentModes.map((mode) => {
          const Icon = modeIcons[mode];
          // The one that is matched with the drawer
          const isCash = mode === "CASH";

          return (
            <div key={mode} className={cn(modeStyle, isCash && "bg-secondary")}>
              <dt
                className={cn(
                  "flex items-center gap-[7px] max-md:text-sm",
                  isCash
                    ? "font-medium text-secondary-foreground"
                    : "text-muted-foreground"
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn("size-4 shrink-0", isCash && "text-brand")}
                />
                {modeNames[mode]}
              </dt>
              <dd className="font-medium tabular-nums md:mt-[5px] md:text-xl md:leading-[26px]">
                {formatRupees(modes[mode])}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

export function LoadingTotals() {
  return (
    <div className={sectionStyle}>
      <div>
        <Skeleton className="my-[3px] h-3.5 w-[70px]" />
        <Skeleton className="my-[5px] h-8 w-[150px] md:h-[38px]" />
      </div>
      <div className={cn(modesStyle, "md:border-l-0")}>
        {paymentModes.map((mode) => (
          <div key={mode} className={modeStyle}>
            <Skeleton className="h-5 w-[147px] max-w-full md:my-[3px] md:h-3.5 md:w-[54px]" />
            <Skeleton className="h-5 w-20 max-md:hidden md:mt-2" />
          </div>
        ))}
      </div>
    </div>
  );
}

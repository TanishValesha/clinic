import { Ellipsis } from "lucide-react";
import Link from "next/link";

import { PatientAvatar } from "@/components/patients/patient-avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { profileFromPayments } from "@/lib/back-links";
import { type DayPayment, describeModes, savedAt } from "@/lib/day-payments";
import { formatRupees } from "@/lib/patients";
import { cn } from "@/lib/utils";

/** Everything below the name, or in columns of their own on wide screens. */
const rowStyle =
  "grid grid-cols-[40px_minmax(0,1fr)_auto_44px] gap-x-3 border-b pt-2.5 pr-1.5 pb-[13px] pl-4 md:px-7 lg:min-h-[68px] lg:grid-cols-[84px_36px_minmax(0,1.08fr)_minmax(0,1.05fr)_minmax(0,1.15fr)_124px_44px] lg:items-center lg:gap-x-4 lg:border-row-border lg:py-2.5 lg:pr-2 lg:pl-3";

const avatarPlace = "row-span-3 max-lg:mt-[3px] lg:col-start-2 lg:row-span-1";
const amountPlace = "col-start-3 row-start-1 lg:col-start-6";

function Menu({
  payment,
  onCancel,
}: {
  payment: DayPayment;
  onCancel: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label={`More for ${formatRupees(payment.amount)} from ${payment.patient.name}`}
            className="col-start-4 row-span-3 row-start-1 text-muted-foreground lg:col-start-7 lg:row-span-1"
          />
        }
      >
        <Ellipsis className="size-[18px]" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={2}
        className="w-[190px] rounded-[14px] border border-input p-1.5 shadow-xl shadow-primary/15 ring-0"
      >
        <DropdownMenuItem
          variant="destructive"
          className="min-h-11 rounded-[9px] px-3 text-[15px] leading-5"
          onClick={onCancel}
        >
          Cancel payment
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function PaymentRow({
  payment,
  onCancel,
}: {
  payment: DayPayment;
  onCancel: () => void;
}) {
  const { patient, note, cancelledAt, cancellationReason } = payment;
  const saved = savedAt(payment);
  const modes = describeModes(payment.parts);

  return (
    <li className={rowStyle}>
      <p className="text-muted-foreground max-lg:hidden">
        {saved.day && (
          <span className="block text-[13px] leading-[18px] whitespace-nowrap">
            Saved {saved.day},
          </span>
        )}
        {saved.time}
      </p>
      <PatientAvatar
        name={patient.name}
        className={cn(
          avatarPlace,
          "size-10 rounded-[12px] text-[13px] text-body-soft lg:size-9 lg:rounded-lg lg:text-xs"
        )}
      />
      <p className="min-w-0 wrap-anywhere max-lg:mb-0.5 max-lg:text-base max-lg:leading-[21px] lg:-ml-1">
        <Link
          href={profileFromPayments(patient.id, payment.paymentDate)}
          className="relative inline-block rounded-md font-medium text-brand outline-hidden after:absolute after:inset-x-0 after:-inset-y-[11px] hover:underline focus-visible:outline-3 focus-visible:outline-ring/45"
        >
          {patient.name}
        </Link>
      </p>
      <p
        className={cn(
          amountPlace,
          "text-right text-base leading-[21px] font-medium whitespace-nowrap",
          cancelledAt && "text-muted-foreground line-through"
        )}
      >
        {formatRupees(payment.amount)}
      </p>
      <p className="col-span-2 col-start-2 row-start-2 text-sm leading-5 text-muted-foreground lg:hidden">
        {saved.day ? `Saved ${saved.day}, ` : ""}
        {saved.time} · {modes}
      </p>
      <p className="text-body-soft max-lg:hidden lg:col-start-4 lg:row-start-1">
        {modes}
      </p>
      {(cancelledAt || note) && (
        <div className="col-span-2 col-start-2 row-start-3 mt-0.5 wrap-anywhere max-lg:text-sm max-lg:leading-5 lg:col-span-1 lg:col-start-5 lg:row-start-1 lg:mt-0">
          {cancelledAt && (
            <p className="text-body-soft">
              <span className="mr-2 inline-block rounded-[6px] bg-status-inactive px-2 py-px align-[1px] text-xs leading-[18px] whitespace-nowrap text-status-inactive-foreground">
                Cancelled
              </span>
              {cancellationReason}
            </p>
          )}
          {note && (
            <p className="text-sm leading-[19px] text-muted-foreground">
              {note}
            </p>
          )}
        </div>
      )}
      {!cancelledAt && <Menu payment={payment} onCancel={onCancel} />}
    </li>
  );
}

export function PaymentList({
  payments,
  onCancel,
}: {
  payments: DayPayment[];
  onCancel: (payment: DayPayment) => void;
}) {
  return (
    <ul
      aria-label="Payments, newest first"
      className="pb-10 tabular-nums lg:px-4 lg:pt-1"
    >
      {payments.map((payment) => (
        <PaymentRow
          key={payment.id}
          payment={payment}
          onCancel={() => onCancel(payment)}
        />
      ))}
    </ul>
  );
}

export function LoadingPayments() {
  return (
    <div className="lg:px-4 lg:pt-1">
      {Array.from({ length: 6 }, (_, row) => (
        <div key={row} className={rowStyle}>
          <Skeleton className="h-3.5 w-[60px] max-lg:hidden" />
          <Skeleton className={cn(avatarPlace, "size-10 lg:size-9")} />
          <Skeleton className="my-1 h-3.5 w-32 max-w-full lg:-ml-1" />
          <Skeleton
            className={cn(
              amountPlace,
              "my-1 h-3.5 w-[62px] justify-self-end lg:w-[76px]"
            )}
          />
          <Skeleton className="col-start-2 row-start-2 my-1 h-3 w-[88px] lg:col-start-4 lg:row-start-1 lg:h-3.5 lg:w-[70px]" />
        </div>
      ))}
    </div>
  );
}

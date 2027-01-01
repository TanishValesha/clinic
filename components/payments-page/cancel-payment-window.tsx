import { useId, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { refreshDuesCount } from "@/hooks/use-dues-count";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  cancelPayment,
  type DayPayment,
  describeDate,
  describeModes,
} from "@/lib/day-payments";
import { ApiError, formatRupees } from "@/lib/patients";

const OTHER = "Other";
const reasons = ["Wrong amount", "Wrong patient", "Entered twice", OTHER];

const formId = "cancel-payment-form";

function CancelForm({
  payment,
  saving,
  onSaving,
  onClose,
  onCancelled,
}: {
  payment: DayPayment;
  saving: boolean;
  onSaving: (saving: boolean) => void;
  onClose: () => void;
  onCancelled: (reason: string) => void;
}) {
  const id = useId();
  const [reason, setReason] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  const [failed, setFailed] = useState(false);

  const amount = formatRupees(payment.amount);
  const { name } = payment.patient;

  const needsReason = tried && !reason;
  const needsText = tried && reason === OTHER && !text.trim();
  const problem = needsReason
    ? "Choose a reason"
    : needsText
      ? "Write the reason"
      : failed
        ? "The payment wasn’t cancelled. Please try again."
        : null;

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;

    setTried(true);
    const written = reason === OTHER ? text.trim() : reason;
    if (!written) {
      if (reason === OTHER) document.getElementById(`${id}-other`)?.focus();
      return;
    }

    onSaving(true);
    setFailed(false);

    try {
      await cancelPayment(payment.id, written);
      toast(`Payment cancelled. ${amount} is due again`);
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 409)) {
        setFailed(true);
        onSaving(false);
        return;
      }
      // On another device, or by an earlier try whose answer got lost
      toast("This payment was already cancelled");
    }

    onSaving(false);
    refreshDuesCount();
    onCancelled(written);
    onClose();
  }

  const facts = [
    { label: "Patient", value: name, strong: true },
    { label: "Amount", value: amount, strong: true },
    { label: "Paid by", value: describeModes(payment.parts) },
    { label: "Date", value: describeDate(payment) },
  ];

  return (
    <>
      <form
        id={formId}
        noValidate
        onSubmit={save}
        className="flex min-h-0 flex-1 flex-col gap-[18px] overflow-y-auto overscroll-contain px-4 pb-[22px] leading-[21px] md:px-6"
      >
        <dl className="border-t tabular-nums">
          {facts.map(({ label, value, strong }) => (
            <div key={label} className="flex gap-4 border-b py-[9px]">
              <dt className="w-[72px] shrink-0 text-muted-foreground">
                {label}
              </dt>
              <dd
                className={
                  strong
                    ? "min-w-0 flex-1 font-medium wrap-anywhere"
                    : "min-w-0 flex-1"
                }
              >
                {value}
              </dd>
            </div>
          ))}
        </dl>

        <p className="text-body-soft">
          {amount} will be added back to {name}’s dues. The payment stays in the
          list as cancelled.
        </p>

        <div className="flex flex-col gap-2">
          <span
            id={`${id}-reason`}
            className="text-sm leading-5 text-body-soft"
          >
            Reason
          </span>
          <div
            role="group"
            aria-labelledby={`${id}-reason`}
            aria-describedby={`${id}-problem`}
            className="grid grid-cols-2 gap-2"
          >
            {reasons.map((option) => (
              <Button
                key={option}
                variant="outline"
                aria-pressed={reason === option}
                data-invalid={needsReason || undefined}
                onClick={() => {
                  setReason(option);
                  setTried(false);
                }}
                className="h-[46px] px-2.5 text-body-soft data-invalid:border-destructive aria-pressed:border-chart-4 aria-pressed:bg-accent aria-pressed:text-secondary-foreground max-md:text-base"
              >
                {option}
              </Button>
            ))}
          </div>

          {reason === OTHER && (
            <div className="mt-1.5 flex flex-col gap-1.5">
              <label
                htmlFor={`${id}-other`}
                className="text-sm leading-5 text-body-soft"
              >
                What happened?
              </label>
              <Input
                id={`${id}-other`}
                autoFocus
                autoComplete="off"
                maxLength={80}
                value={text}
                aria-invalid={needsText || undefined}
                aria-describedby={`${id}-problem`}
                onChange={(event) => setText(event.target.value)}
                className="h-[46px]"
              />
            </div>
          )}

          <p
            id={`${id}-problem`}
            role="alert"
            className="text-sm leading-[19px] text-destructive empty:hidden"
          >
            {problem}
          </p>
        </div>
      </form>

      <div className="flex shrink-0 gap-2.5 border-t px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] *:h-[46px] *:flex-1 *:px-3 max-md:*:text-base md:px-6">
        <Button variant="outline" disabled={saving} onClick={onClose}>
          Keep payment
        </Button>
        <Button
          type="submit"
          form={formId}
          aria-disabled={saving}
          className="font-medium"
        >
          {saving ? "Cancelling…" : "Cancel payment"}
        </Button>
      </div>
    </>
  );
}

const titleStyle =
  "shrink-0 px-4 pt-[22px] pb-[18px] text-[21px] leading-[27px] font-medium md:px-6";

/** Asks why before a payment is cancelled. Give it a `key` per opening. */
export function CancelPaymentWindow({
  payment,
  open,
  onClose,
  onCancelled,
}: {
  payment: DayPayment;
  open: boolean;
  onClose: () => void;
  /** Called as well when it turns out to be cancelled already. */
  onCancelled: (reason: string) => void;
}) {
  const isPhone = useIsMobile();
  const [saving, setSaving] = useState(false);

  const handleOpenChange = (next: boolean, details: { cancel: () => void }) => {
    if (next) return;
    if (saving) details.cancel();
    else onClose();
  };

  const title = "Cancel this payment?";
  const form = (
    <CancelForm
      payment={payment}
      saving={saving}
      onSaving={setSaving}
      onClose={onClose}
      onCancelled={onCancelled}
    />
  );

  if (isPhone) {
    return (
      <Drawer open={open} onOpenChange={handleOpenChange}>
        <DrawerContent
          className="text-base data-[swipe-direction=down]:rounded-t-[24px] data-[swipe-direction=down]:border-t-0"
          style={
            {
              "--drawer-content-height": "auto",
              "--drawer-content-max-height":
                "calc(var(--screen-height) - 72px)",
            } as React.CSSProperties
          }
        >
          <DrawerTitle className={titleStyle}>{title}</DrawerTitle>
          {form}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[calc(var(--screen-height)-48px)] w-[calc(100%-48px)] flex-col gap-0 overflow-hidden rounded-[18px] p-0 text-[15px] shadow-2xl shadow-primary/30 ring-0 sm:max-w-[480px]"
      >
        <DialogTitle className={titleStyle}>{title}</DialogTitle>
        {form}
      </DialogContent>
    </Dialog>
  );
}

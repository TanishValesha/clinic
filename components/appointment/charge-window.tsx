import { useState } from "react";
import { toast } from "sonner";

import {
  fieldProps,
  focusFirstError,
  FormField,
  FormFooter,
} from "@/components/layout/form-parts";
import { FormWindow } from "@/components/layout/form-window";
import { RupeesField } from "@/components/payments/rupees-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { refreshDuesCount } from "@/hooks/use-dues-count";
import type { AppointmentDetails } from "@/lib/appointments";
import { shortDate } from "@/lib/days";
import { ApiError, formatRupees } from "@/lib/patients";
import { type Charge, saveCharge } from "@/lib/payments";
import { subtract, toAmount } from "@/lib/rupee-input";

const AMOUNT_ID = "charge-amount";
const DISCOUNT_ID = "charge-discount";
const REASON_ID = "charge-reason";

/** What is wrong with the amounts, by field. */
function findProblems(amount: number, discount: number, paid: number) {
  if (amount === 0) {
    return {
      amount: "Enter the charge. For a free visit, give it all as a discount",
    };
  }
  if (amount < paid) {
    return { amount: `${formatRupees(paid)} is already paid` };
  }
  if (discount > amount) {
    return { discount: "The discount can’t be more than the charge" };
  }
  if (subtract(amount, discount) < paid) {
    return {
      discount: `${formatRupees(paid)} is already paid, so the discount can be ${formatRupees(subtract(amount, paid))} at most`,
    };
  }
  return {};
}

/** Changes what a visit costs by hand. Give it a `key` per opening. */
export function ChargeWindow({
  appointment: { id, patient, appointmentDate, treatments },
  charge,
  open,
  onClose,
  onSaved,
  onOutdated,
}: {
  appointment: AppointmentDetails;
  /** Null when the visit has none yet. */
  charge: Charge | null;
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  /** Called when the charge or payments are no longer what was shown. */
  onOutdated: () => void;
}) {
  const [start] = useState({
    amount: charge ? toAmount(charge.amount) : "",
    discount: charge?.discount ? toAmount(charge.discount) : "",
    reason: charge?.adjustmentReason ?? "",
  });
  const [values, setValues] = useState(start);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const amount = Number(values.amount);
  const discount = Number(values.discount);
  const paid = charge?.paid ?? 0;
  const original = charge
    ? (charge.originalAmount ?? charge.amount)
    : treatments.reduce((sum, { price }) => sum + Number(price), 0);
  const problems: { amount?: string; discount?: string } = findProblems(
    amount,
    discount,
    paid
  );
  const isValid = !problems.amount && !problems.discount;
  const shown = tried ? problems : {};
  const hasChanges =
    values.amount !== start.amount ||
    values.discount !== start.discount ||
    values.reason !== start.reason;

  const set = (change: Partial<typeof values>) =>
    setValues((current) => ({ ...current, ...change }));

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;

    setTried(true);
    if (!isValid) {
      focusFirstError(null, event);
      return;
    }
    if (!hasChanges) {
      onClose();
      return;
    }

    setSaving(true);
    setSaveError(null);
    try {
      await saveCharge(
        charge ? { chargeId: charge.id } : { appointmentId: id },
        { amount, discount, reason: values.reason.trim() || null }
      );
    } catch (error) {
      setSaving(false);
      if (error instanceof ApiError && error.status === 409) {
        setSaveError(
          "The charge or its payments have just changed. Check the amounts and save again."
        );
        onOutdated();
      } else {
        setSaveError("The charge wasn’t saved. Please try again.");
      }
      return;
    }

    setSaving(false);
    toast(
      `Charge saved, ${formatRupees(subtract(amount, discount))} for this visit`
    );
    refreshDuesCount();
    onSaved();
    onClose();
  }

  return (
    <FormWindow
      open={open}
      size="compact"
      title={charge ? "Change charge" : "Add charge"}
      description={`${patient.name}, ${shortDate(appointmentDate)}`}
      hasChanges={hasChanges}
      busy={saving}
      firstFieldId={AMOUNT_ID}
      onClose={onClose}
    >
      {(requestClose) => (
        <form
          noValidate
          onSubmit={save}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-4 pt-[18px] pb-[22px] md:px-6">
            <FormField id={AMOUNT_ID} label="Charge" error={shown.amount}>
              <RupeesField
                {...fieldProps(
                  AMOUNT_ID,
                  shown.amount ? { message: shown.amount } : undefined
                )}
                allowPaise
                value={values.amount}
                onChange={(next) => set({ amount: next })}
              />
              {original > 0 && (
                <div className="flex min-h-6 items-center justify-between gap-3 text-sm leading-5 text-muted-foreground">
                  From the treatments: {formatRupees(original)}
                  {amount !== original && (
                    <Button
                      variant="ghost"
                      className="-my-2 -mr-2.5 h-10 px-2.5 text-sm font-medium text-brand hover:text-brand max-md:h-11"
                      onClick={() => set({ amount: toAmount(original) })}
                    >
                      Use this
                    </Button>
                  )}
                </div>
              )}
            </FormField>

            <FormField id={DISCOUNT_ID} label="Discount" error={shown.discount}>
              <RupeesField
                {...fieldProps(
                  DISCOUNT_ID,
                  shown.discount ? { message: shown.discount } : undefined
                )}
                allowPaise
                placeholder="0"
                value={values.discount}
                onChange={(next) => set({ discount: next })}
              />
            </FormField>

            <FormField id={REASON_ID} label="Reason">
              <Input
                id={REASON_ID}
                autoComplete="off"
                maxLength={200}
                placeholder="Optional, such as “regular patient”"
                value={values.reason}
                onChange={(event) => set({ reason: event.target.value })}
              />
            </FormField>

            <div
              aria-live="polite"
              className="flex items-baseline justify-between gap-4 rounded-[12px] bg-surface-tint px-3.5 py-3 tabular-nums"
            >
              <span>
                <span className="font-medium">This visit costs</span>
                {paid > 0 && (
                  <span className="mt-0.5 block text-sm leading-5 text-muted-foreground">
                    {formatRupees(paid)} paid
                    {isValid &&
                      `, ${formatRupees(subtract(subtract(amount, discount), paid))} left`}
                  </span>
                )}
              </span>
              <span className="text-lg leading-6 font-medium">
                {isValid ? formatRupees(subtract(amount, discount)) : "–"}
              </span>
            </div>
          </div>

          <FormFooter
            action="Save charge"
            busyAction="Saving…"
            busy={saving}
            error={saveError}
            onCancel={requestClose}
          />
        </form>
      )}
    </FormWindow>
  );
}

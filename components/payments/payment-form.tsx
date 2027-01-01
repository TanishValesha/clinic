import { useEffect, useRef } from "react";
import { Controller, type UseFormReturn, useWatch } from "react-hook-form";

import { DateField } from "@/components/layout/date-field";
import {
  fieldProps,
  focusFirstError,
  FormField,
} from "@/components/layout/form-parts";
import { ModePicker } from "@/components/payments/mode-picker";
import { RupeesField } from "@/components/payments/rupees-field";
import { OnlyVisit, VisitSelect } from "@/components/payments/visit-select";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { todayInIndia } from "@/lib/days";
import { formatRupees } from "@/lib/patients";
import { optionFor, type VisitOption } from "@/lib/payment-options";
import {
  quickAmounts,
  splitAmount,
  subtract,
  toAmount,
} from "@/lib/rupee-input";
import { cn } from "@/lib/utils";
import {
  type FormMode,
  type PaymentFormValues,
  tooMuch,
} from "@/lib/validations/payment-form.schema";

export const AMOUNT_FIELD_ID = "payment-amount";

function BalanceBar({ pending, amount }: { pending: number; amount: number }) {
  const left = subtract(pending, amount);

  return (
    <div>
      <div
        aria-hidden="true"
        className="h-2.5 overflow-hidden rounded-[5px] bg-stripes inset-ring inset-ring-input"
      >
        <div
          className="h-full rounded-[5px] bg-chart-4 transition-[width] duration-250 ease-out motion-reduce:transition-none"
          style={{ width: `${Math.min(100, (amount / pending) * 100)}%` }}
        />
      </div>
      <div
        aria-live="polite"
        className="mt-[7px] flex justify-between gap-3 text-sm leading-5"
      >
        <span className="text-muted-foreground">
          Pending {formatRupees(pending)}
        </span>
        <span
          className={cn(
            "text-right font-medium",
            left < 0 && "text-destructive",
            left === 0 && "text-status-completed-foreground"
          )}
        >
          {left < 0
            ? "Too much"
            : left === 0
              ? "Fully paid after this"
              : `${formatRupees(left)} left after this`}
        </span>
      </div>
    </div>
  );
}

export function PaymentForm({
  form,
  options,
  saveError,
  onSubmit,
  onCancel,
}: {
  form: UseFormReturn<PaymentFormValues>;
  options: VisitOption[];
  saveError: string | null;
  onSubmit: (values: PaymentFormValues) => Promise<void>;
  onCancel: () => void;
}) {
  const split = useRef<HTMLDivElement>(null);
  const { control, register, setValue, clearErrors } = form;
  const { errors, isSubmitting } = form.formState;
  const [chargeId, amount, mode, cash, upi] = useWatch({
    control,
    name: ["chargeId", "amount", "mode", "cash", "upi"],
  });

  const visit = optionFor(options, chargeId);

  // The form comes after the window, once the dues have loaded. Not for touch,
  // because the keyboard would cover the form
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const field = document.getElementById(AMOUNT_FIELD_ID);
    if (field instanceof HTMLInputElement) field.select();
  }, []);
  const received = Number(amount);
  const isTooMuch = received > visit.due;
  const amountError = isTooMuch ? tooMuch(visit.due) : errors.amount?.message;
  const allowPaise = !Number.isInteger(visit.due);

  function changeAmount(next: string) {
    setValue("amount", next, { shouldDirty: true });

    // The cash stays as typed, and UPI takes the rest
    const fits = cash !== "" && Number(cash) <= Number(next);
    setValue("cash", fits ? cash : "");
    setValue("upi", fits ? splitAmount(cash, Number(next)).other : "");
    clearErrors(["amount", "cash"]);
  }

  function changeVisit(option: VisitOption) {
    setValue("chargeId", option.id, { shouldDirty: true });
    changeAmount(toAmount(option.due));
    setValue("cash", "");
    setValue("upi", "");
  }

  function changePart(part: "cash" | "upi", next: string) {
    const { typed, other } = splitAmount(next, received);

    setValue(part, typed, { shouldDirty: true });
    setValue(part === "cash" ? "upi" : "cash", other, { shouldDirty: true });
    clearErrors("cash");
  }

  function changeMode(next: FormMode) {
    setValue("mode", next, { shouldDirty: true });
    clearErrors("cash");

    if (next === "SPLIT" && mode !== "SPLIT") {
      requestAnimationFrame(() => {
        split.current?.querySelector("input")?.focus({ preventScroll: true });
        split.current?.scrollIntoView({ block: "nearest" });
      });
    }
  }

  const saveLabel =
    received > 0 && !isTooMuch
      ? `Save ${formatRupees(received)}`
      : "Save payment";

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(onSubmit, focusFirstError)}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-4 pt-[18px] pb-[22px] md:px-6">
        <div className="flex flex-col gap-1.5">
          <span
            id="payment-visit-label"
            className="text-sm leading-5 text-body-soft"
          >
            Payment for
          </span>
          {options.length > 1 ? (
            <VisitSelect
              id="payment-visit"
              options={options}
              value={visit}
              onChange={changeVisit}
            />
          ) : (
            <OnlyVisit option={visit} />
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          <FormField
            id={AMOUNT_FIELD_ID}
            label="Amount received"
            error={amountError}
          >
            <RupeesField
              {...fieldProps(
                AMOUNT_FIELD_ID,
                amountError ? { message: amountError } : undefined
              )}
              large
              allowPaise={allowPaise}
              value={amount}
              onChange={changeAmount}
            />
          </FormField>

          <div
            role="group"
            aria-label="Quick amounts"
            className="flex flex-wrap gap-2"
          >
            {quickAmounts(visit.due).map(({ name, amount: quick }) => (
              <Button
                key={name}
                variant="outline"
                aria-pressed={received === quick}
                onClick={() => changeAmount(toAmount(quick))}
                className="text-body-soft aria-pressed:border-chart-4 aria-pressed:bg-accent aria-pressed:text-secondary-foreground max-md:h-11 max-md:px-3 max-md:text-base max-md:leading-5"
              >
                {name}
                {name === "Full" && (
                  <span className="-ml-1 max-md:hidden">
                    {formatRupees(quick)}
                  </span>
                )}
              </Button>
            ))}
          </div>

          <BalanceBar pending={visit.due} amount={received} />
        </div>

        <div
          role="group"
          aria-labelledby="payment-mode-label"
          className="flex flex-col gap-1.5"
        >
          <span
            id="payment-mode-label"
            className="text-sm leading-5 text-body-soft"
          >
            Paid by
          </span>
          <ModePicker value={mode} onChange={changeMode} />

          {mode === "SPLIT" && (
            <div
              ref={split}
              className="mt-2 flex scroll-mb-4 flex-col gap-1.5 rounded-[12px] bg-surface-tint p-3.5"
            >
              <div className="grid grid-cols-[minmax(0,1fr)_20px_minmax(0,1fr)] items-end gap-2">
                <FormField id="payment-cash" label="Cash">
                  <RupeesField
                    {...fieldProps("payment-cash", errors.cash)}
                    allowPaise={allowPaise}
                    value={cash}
                    onChange={(next) => changePart("cash", next)}
                  />
                </FormField>
                <span
                  aria-hidden="true"
                  className="text-center leading-[48px] text-muted-foreground"
                >
                  +
                </span>
                <FormField id="payment-upi" label="UPI">
                  <RupeesField
                    {...fieldProps("payment-upi", errors.cash)}
                    aria-describedby={
                      errors.cash ? "payment-cash-error" : undefined
                    }
                    allowPaise={allowPaise}
                    value={upi}
                    onChange={(next) => changePart("upi", next)}
                  />
                </FormField>
              </div>
              {errors.cash ? (
                <FieldError
                  id="payment-cash-error"
                  className="text-[13px] leading-[18px]"
                >
                  {errors.cash.message}
                </FieldError>
              ) : (
                <p className="text-[13px] leading-[18px] text-muted-foreground">
                  {cash === ""
                    ? "Enter one amount and the other fills in"
                    : `Adds up to ${formatRupees(received)}`}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="grid gap-5 md:grid-cols-2 md:gap-4">
          <Controller
            control={control}
            name="date"
            render={({ field, fieldState }) => (
              <FormField
                id="payment-date"
                label="Date"
                error={fieldState.error?.message}
              >
                <DateField
                  {...fieldProps("payment-date", fieldState.error)}
                  value={field.value}
                  onChange={field.onChange}
                  max={todayInIndia()}
                />
              </FormField>
            )}
          />
          <FormField id="payment-note" label="Note" error={errors.note?.message}>
            <Input
              {...register("note")}
              {...fieldProps("payment-note", errors.note)}
              autoComplete="off"
              placeholder="Optional"
            />
          </FormField>
        </div>
      </div>

      <div className="shrink-0 border-t bg-background px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] md:px-6">
        {saveError && (
          <p role="alert" className="mb-3 text-sm text-destructive">
            {saveError}
          </p>
        )}
        <div className="flex gap-2.5 *:h-[46px] *:px-3 max-md:*:text-base max-md:*:leading-5">
          <Button variant="outline" className="flex-1" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="submit"
            className="flex-2 font-medium"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving…" : saveLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}

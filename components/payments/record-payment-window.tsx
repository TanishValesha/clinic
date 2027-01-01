import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormWindow } from "@/components/layout/form-window";
import { PatientAvatar } from "@/components/patients/patient-avatar";
import { AMOUNT_FIELD_ID, PaymentForm } from "@/components/payments/payment-form";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { refreshDuesCount } from "@/hooks/use-dues-count";
import { useLoad } from "@/hooks/use-load";
import { todayInIndia } from "@/lib/days";
import { ApiError, formatRupees } from "@/lib/patients";
import { optionFor, visitOptions } from "@/lib/payment-options";
import { fetchAccount, newRequestId, savePayment } from "@/lib/payments";
import { toAmount } from "@/lib/rupee-input";
import {
  paymentFormSchema,
  type PaymentFormValues,
  toPaymentInput,
} from "@/lib/validations/payment-form.schema";

interface Payer {
  id: string;
  name: string;
}

function LoadingForm() {
  return (
    <div
      role="status"
      aria-label="Loading dues"
      className="flex flex-col gap-7 px-4 pt-11 pb-6 md:h-[514px] md:px-6"
    >
      <Skeleton className="h-14 rounded-lg" />
      <Skeleton className="h-15 rounded-lg" />
      <Skeleton className="h-10 w-3/4 rounded-lg" />
      <Skeleton className="h-[62px] rounded-[12px]" />
      <Skeleton className="h-11 rounded-lg" />
    </div>
  );
}

function Message({
  text,
  action,
  onAction,
}: {
  text: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-[72px] text-center">
      <p className="font-medium">{text}</p>
      <Button variant="outline" className="max-md:h-11" onClick={onAction}>
        {action}
      </Button>
    </div>
  );
}

/** Records what a patient pays. Give it a `key`, so that each one starts new. */
export function RecordPaymentWindow({
  patient,
  open,
  onClose,
  onChanged,
}: {
  patient: Payer;
  open: boolean;
  onClose: () => void;
  /** Called when the balance is no longer what was shown. */
  onChanged: () => void;
}) {
  // The same for every try, so a payment that did arrive isn't saved again
  const [requestId] = useState(newRequestId);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Held here rather than in the form, so that turning a phone doesn't lose
  // what was typed when the drawer changes into a dialog
  const form = useForm<PaymentFormValues>({
    resolver: (values, context, resolverOptions) =>
      zodResolver(
        paymentFormSchema((id) => optionFor(account.data!.options, id).due)
      )(values, context, resolverOptions),
    defaultValues: {
      chargeId: "",
      amount: "",
      mode: "UPI",
      cash: "",
      upi: "",
      date: todayInIndia(),
      note: "",
    },
    shouldFocusError: false,
  });
  const { isDirty, isSubmitting } = form.formState;

  const account = useLoad(open ? patient.id : null, async (signal) => {
    const { balanceDue, charges } = await fetchAccount(patient.id, signal);
    const options = visitOptions(balanceDue, charges);

    if (!signal.aborted && balanceDue > 0) {
      const chosen = optionFor(options, form.getValues("chargeId"));
      // Fills in the full amount, but never replaces what was typed
      form.reset(
        {
          ...form.formState.defaultValues,
          chargeId: options[0].id,
          amount: toAmount(chosen.due),
        },
        { keepDirtyValues: true }
      );
    }

    return { balanceDue, options };
  });

  async function save(values: PaymentFormValues) {
    const visit = optionFor(account.data!.options, values.chargeId);
    setSaveError(null);

    try {
      await savePayment(
        toPaymentInput({ ...values, chargeId: visit.id }, patient.id, requestId)
      );
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setSaveError(
          error.message.includes("already recorded")
            ? "An earlier try was already saved. Close this window and check the balance."
            : "The dues have changed. Check the amount and save again."
        );
        account.retry();
        onChanged();
      } else {
        setSaveError("The payment wasn’t saved. Please try again.");
      }
      return;
    }

    toast(
      `${formatRupees(Number(values.amount))} received from ${patient.name}`
    );
    refreshDuesCount();
    onChanged();
    onClose();
  }

  return (
    <FormWindow
      open={open}
      size="narrow"
      leading={
        <PatientAvatar
          name={patient.name}
          className="size-[42px] rounded-[12px] bg-avatar-strong text-sm text-avatar-strong-foreground"
        />
      }
      title="Record payment"
      description={patient.name}
      hasChanges={isDirty}
      busy={isSubmitting}
      firstFieldId={AMOUNT_FIELD_ID}
      onClose={onClose}
    >
      {(requestClose) => {
        if (account.error) {
          return (
            <Message
              text="The dues couldn’t be loaded"
              action="Try again"
              onAction={account.retry}
            />
          );
        }
        if (!account.data) return <LoadingForm />;
        if (account.data.balanceDue === 0) {
          return (
            <Message
              text="Nothing is pending"
              action="Close"
              onAction={onClose}
            />
          );
        }

        return (
          <PaymentForm
            form={form}
            options={account.data.options}
            saveError={saveError}
            onSubmit={save}
            onCancel={requestClose}
          />
        );
      }}
    </FormWindow>
  );
}

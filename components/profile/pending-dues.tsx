import { Button } from "@/components/ui/button";
import { visitDate } from "@/lib/patient-visits";
import { formatRupees } from "@/lib/patients";
import type { PatientAccount } from "@/lib/payments";

interface PendingDuesProps {
  account: {
    data: PatientAccount | null;
    error: unknown;
    retry: () => void;
  };
  patientName: string;
  today: string;
  onCollect: () => void;
}

/**
 * What the patient owes, above the details on wide screens. Shows nothing when
 * that is nothing.
 */
export function PendingDues({
  account: { data: account, error, retry },
  patientName,
  today,
  onCollect,
}: PendingDuesProps) {
  // Oldest first
  const unpaid = account?.charges.filter((charge) => charge.due > 0) ?? [];
  // A failure is said, because nothing would look like there are no dues
  const failed = !account && Boolean(error);
  if (!failed && unpaid.length === 0) return null;

  return (
    <section
      aria-label="Pending dues"
      className="flex flex-col gap-2 border-b pb-6 max-lg:hidden"
    >
      <h2 className="text-lg leading-6 font-medium">Pending dues</h2>
      <div className="flex items-center gap-3">
        {account ? (
          <div className="min-w-0 flex-1">
            <p className="text-[28px] leading-9 font-medium wrap-anywhere">
              {formatRupees(account.balanceDue)}
            </p>
            <p className="text-muted-foreground">
              {unpaid.length === 1
                ? `1 visit, ${visitDate(unpaid[0].chargeDate, today)}`
                : `${unpaid.length} visits, oldest ${visitDate(unpaid[0].chargeDate, today)}`}
            </p>
          </div>
        ) : (
          <p role="alert" className="min-w-0 flex-1">
            Dues couldn’t be loaded
          </p>
        )}
        {account ? (
          <Button
            size="lg"
            aria-label={`Collect dues from ${patientName}`}
            className="font-medium"
            onClick={onCollect}
          >
            Collect
          </Button>
        ) : (
          <Button variant="outline" onClick={retry}>
            Try again
          </Button>
        )}
      </div>
    </section>
  );
}

/** The same in one button, for the top of phones and tablets. */
export function DuesButton({
  account: { data: account, error, retry },
  patientName,
  onCollect,
}: Omit<PendingDuesProps, "today">) {
  if (account && account.balanceDue > 0) {
    const amount = `${formatRupees(account.balanceDue)} due`;

    return (
      <Button
        variant="outline"
        size="lg"
        aria-label={`${amount}, collect from ${patientName}`}
        className="px-3.5 font-medium text-brand hover:text-brand"
        onClick={onCollect}
      >
        {amount}
      </Button>
    );
  }

  if (!account && error) {
    return (
      <Button
        variant="outline"
        size="lg"
        aria-label="Dues couldn’t be loaded, try again"
        className="px-3.5"
        onClick={retry}
      >
        Reload dues
      </Button>
    );
  }

  return null;
}

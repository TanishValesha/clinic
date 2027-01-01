import { ApiError, formatRupees } from "@/lib/patients";
import type { AddVisitChargeInput } from "@/lib/validations/charge.schema";
import type { CreatePaymentInput } from "@/lib/validations/payment.schema";

/** What is owed for one visit, or an old due that was entered by hand. */
export interface Charge {
  id: string;
  appointmentId: string | null;
  /** YYYY-MM-DD */
  chargeDate: string;
  /** Rupees, before the discount. */
  amount: number;
  discount: number;
  /**
   * What the amount was before it was changed by hand, or 0 when the visit had
   * none. Null when it is unchanged.
   */
  originalAmount: number | null;
  /** When the amount or the discount was last changed by hand. */
  adjustedAt: string | null;
  adjustmentReason: string | null;
  /** Rupees received so far. */
  paid: number;
  /** Rupees still to pay. */
  due: number;
  note: string | null;
  treatments: string[];
}

export interface PatientAccount {
  balanceDue: number;
  /** Oldest first, with the ones that are paid. */
  charges: Charge[];
}

/** The treatments, or what else the money is for. */
export const chargeName = ({ treatments, note, appointmentId }: Charge) =>
  treatments.join(", ") ||
  note ||
  (appointmentId ? "Treatment not recorded" : "Old due");

/** What was changed by hand, such as "Charge changed by hand, was ₹7,000". */
export function describeAdjustments({
  originalAmount,
  discount,
}: Pick<Charge, "originalAmount" | "discount">) {
  const parts: string[] = [];

  if (originalAmount === 0) parts.push("Charge entered by hand");
  else if (originalAmount !== null) {
    parts.push(`Charge changed by hand, was ${formatRupees(originalAmount)}`);
  }
  if (discount > 0) parts.push(`${formatRupees(discount)} discount`);

  return parts.join(" · ");
}

/** Saves what a visit costs, or adds it when the visit has no charge. */
export async function saveCharge(
  target: { chargeId: string } | { appointmentId: string },
  input: AddVisitChargeInput
) {
  const isNew = "appointmentId" in target;
  const response = await fetch(
    isNew
      ? `/api/appointment/${encodeURIComponent(target.appointmentId)}/charge`
      : `/api/charge/${encodeURIComponent(target.chargeId)}`,
    {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  );

  if (!response.ok) {
    throw new ApiError("Failed to save the charge", response.status);
  }
}

export async function fetchAccount(
  patientId: string,
  signal: AbortSignal
): Promise<PatientAccount> {
  const response = await fetch(
    `/api/patient/${encodeURIComponent(patientId)}/account`,
    { signal }
  );
  if (!response.ok) {
    throw new ApiError("Failed to load the dues", response.status);
  }

  return (await response.json()).data;
}

export async function savePayment(input: CreatePaymentInput) {
  const response = await fetch("/api/payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(body?.message ?? "Request failed", response.status);
  }
}

/** How many patients owe money, as in the list of patients: none archived. */
export async function fetchActiveDuesCount(): Promise<number> {
  const response = await fetch("/api/patient?hasDues=true&limit=1");
  if (!response.ok) {
    throw new ApiError("Failed to count the dues", response.status);
  }

  return (await response.json()).pagination.total;
}

/** An ID for one payment. `crypto.randomUUID` only works on https. */
export function newRequestId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));
  return [
    hex.slice(0, 4),
    hex.slice(4, 6),
    hex.slice(6, 8),
    hex.slice(8, 10),
    hex.slice(10),
  ]
    .map((part) => part.join(""))
    .join("-");
}

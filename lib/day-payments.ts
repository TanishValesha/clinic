import {
  dayInIndia,
  dayOfMonth,
  fullDate,
  longMonth,
  shortMonth,
} from "@/lib/days";
import { ApiError, formatRupees } from "@/lib/patients";
import { formatTime, timeInIndia } from "@/lib/times";
import type { paymentModes } from "@/lib/validations/payment.schema";

export type PaymentMode = (typeof paymentModes)[number];

export const modeNames: Record<PaymentMode, string> = {
  UPI: "UPI",
  CASH: "Cash",
  CARD: "Card",
  BANK: "Bank",
};

/** One save, also when it was split over Cash + UPI. */
export interface DayPayment {
  id: string;
  amount: number;
  parts: { mode: PaymentMode; amount: number }[];
  /** YYYY-MM-DD, as chosen in Record payment. */
  paymentDate: string;
  note: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  /** When it was saved, which can be on a later day. */
  createdAt: string;
  patient: { id: string; name: string };
}

export interface PaymentsOfDay {
  /** Without the cancelled payments. */
  summary: { total: number; modes: Record<PaymentMode, number> };
  /** Newest first. */
  payments: DayPayment[];
}

export async function fetchPaymentsOfDay(
  day: string,
  signal: AbortSignal
): Promise<PaymentsOfDay> {
  const response = await fetch(`/api/payment?date=${day}`, { signal });
  if (!response.ok) {
    throw new ApiError("Failed to load the payments", response.status);
  }

  const { summary, data } = await response.json();
  return { summary, payments: data };
}

export async function cancelPayment(id: string, reason: string) {
  const response = await fetch(
    `/api/payment/${encodeURIComponent(id)}/cancel`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    }
  );
  if (!response.ok) {
    throw new ApiError("Failed to cancel the payment", response.status);
  }
}

/** The same day with one payment cancelled. */
export function withCancelled(
  { summary, payments }: PaymentsOfDay,
  id: string,
  reason: string
): PaymentsOfDay {
  const payment = payments.find((one) => one.id === id && !one.cancelledAt);
  if (!payment) return { summary, payments };

  const modes = { ...summary.modes };
  for (const { mode, amount } of payment.parts) modes[mode] -= amount;

  return {
    summary: { total: summary.total - payment.amount, modes },
    payments: payments.map((one) =>
      one === payment
        ? {
            ...one,
            cancelledAt: new Date().toISOString(),
            cancellationReason: reason,
          }
        : one
    ),
  };
}

/** "UPI", or "Cash ₹5,000 + UPI ₹2,500" */
export function describeModes(parts: DayPayment["parts"]) {
  if (parts.length === 1) return modeNames[parts[0].mode];

  return parts
    .map(({ mode, amount }) => `${modeNames[mode]} ${formatRupees(amount)}`)
    .sort()
    .join(" + ");
}

/** When it was saved. The day is null when that is the day it was paid. */
export function savedAt({ createdAt, paymentDate }: DayPayment) {
  const moment = new Date(createdAt);
  const day = dayInIndia(moment);

  return {
    time: formatTime(timeInIndia(moment)),
    day: day === paymentDate ? null : `${dayOfMonth(day)} ${shortMonth(day)}`,
  };
}

/** "29 December 2026, 5:25 PM" */
export function describeDate(payment: DayPayment) {
  const { time, day } = savedAt(payment);
  return `${fullDate(payment.paymentDate)}, ${day ? `saved ${day}, ` : ""}${time}`;
}

/** "29 December" */
export const dayAndMonth = (day: string) =>
  `${dayOfMonth(day)} ${longMonth(day)}`;

import { and, asc, desc, eq, isNull } from "drizzle-orm";

import { db } from "@/db";
import { patients, payments, type Payment } from "@/db/schema";
import { toPaise, toRupees } from "@/lib/allocate-payments";
import type { CreatePaymentInput } from "@/lib/validations/payment.schema";
import { loadBalances } from "@/services/balance.service";

/** The rows of one save, such as Cash + UPI, as one payment. */
function toPayment(rows: Payment[]) {
  const [first] = rows;
  const paise = rows.reduce((total, row) => total + toPaise(row.amount), 0);

  return {
    id: first.requestId,
    patientId: first.patientId,
    chargeId: first.chargeId,
    amount: toRupees(paise),
    parts: rows.map(({ mode, amount }) => ({ mode, amount: Number(amount) })),
    paymentDate: first.paymentDate,
    note: first.note,
    cancelledAt: first.cancelledAt,
    cancellationReason: first.cancellationReason,
    createdAt: first.createdAt,
  };
}

/** Rows of several payments, in the order they come. */
export function groupPayments(rows: Payment[]) {
  const groups = new Map<string, Payment[]>();

  for (const row of rows) {
    const group = groups.get(row.requestId);
    if (group) group.push(row);
    else groups.set(row.requestId, [row]);
  }

  return [...groups.values()].map(toPayment);
}

/**
 * Records a payment. Sending the same one again returns the saved payment,
 * with `created` false.
 */
export async function createPayment(data: CreatePaymentInput) {
  const rows = data.parts.map((part) => ({
    requestId: data.requestId,
    patientId: data.patientId,
    chargeId: data.chargeId ?? null,
    amount: part.amount.toFixed(2),
    mode: part.mode,
    paymentDate: data.paymentDate,
    note: data.note || null,
  }));

  return await db.transaction(async (tx) => {
    // Locked, so a double-click waits here and then finds the first save.
    // Archived patients can still pay what they owe.
    const [patient] = await tx
      .select({ id: patients.id })
      .from(patients)
      .where(eq(patients.id, data.patientId))
      .for("update");

    if (!patient) {
      throw new Error("PATIENT_NOT_FOUND");
    }

    const saved = await tx
      .select()
      .from(payments)
      .where(eq(payments.requestId, data.requestId))
      .orderBy(asc(payments.mode));

    if (saved.length > 0) {
      const isSame =
        saved.length === rows.length &&
        rows.every((row) =>
          saved.some(
            (other) =>
              other.patientId === row.patientId &&
              other.chargeId === row.chargeId &&
              other.mode === row.mode &&
              other.amount === row.amount &&
              other.paymentDate === row.paymentDate &&
              other.note === row.note
          )
        );

      if (!isSame) {
        throw new Error("PAYMENT_ALREADY_SAVED");
      }

      return { payment: toPayment(saved), created: false };
    }

    const balances = await loadBalances(tx, data.patientId);
    let pending = balances.balanceDue;

    if (data.chargeId) {
      const charge = balances.charges.find(({ id }) => id === data.chargeId);

      if (!charge) {
        throw new Error("CHARGE_NOT_FOUND");
      }
      pending = charge.due;
    }

    const received = rows.reduce(
      (total, row) => total + toPaise(row.amount),
      0
    );
    if (received > toPaise(pending)) {
      throw new PaymentTooHighError(pending);
    }

    const added = await tx.insert(payments).values(rows).returning();

    return { payment: toPayment(added), created: true };
  });
}

/** The payments of one day, newest first, with the totals for each mode. */
export async function getPaymentsOfDay(date: string) {
  const rows = await db
    .select({
      payment: payments,
      patient: { id: patients.id, name: patients.name, phone: patients.phone },
    })
    .from(payments)
    .innerJoin(patients, eq(patients.id, payments.patientId))
    .where(eq(payments.paymentDate, date))
    .orderBy(
      desc(payments.createdAt),
      asc(payments.requestId),
      asc(payments.mode)
    );

  // In paise. Cancelled payments are listed, but not counted.
  const modes = { UPI: 0, CASH: 0, CARD: 0, BANK: 0 };
  for (const { payment } of rows) {
    if (!payment.cancelledAt) modes[payment.mode] += toPaise(payment.amount);
  }

  const patientOf = new Map(
    rows.map(({ patient }) => [patient.id, patient])
  );

  return {
    summary: {
      date,
      total: toRupees(modes.UPI + modes.CASH + modes.CARD + modes.BANK),
      modes: {
        UPI: toRupees(modes.UPI),
        CASH: toRupees(modes.CASH),
        CARD: toRupees(modes.CARD),
        BANK: toRupees(modes.BANK),
      },
    },
    data: groupPayments(rows.map(({ payment }) => payment)).map(
      (payment) => ({
        ...payment,
        patient: patientOf.get(payment.patientId),
      })
    ),
  };
}

export class PaymentTooHighError extends Error {
  constructor(readonly pending: number) {
    super("PAYMENT_TOO_HIGH");
  }
}

/** Cancels every part of a payment. It stays in the records. */
export async function cancelPayment(id: string, reason: string) {
  const cancelled = await db
    .update(payments)
    .set({ cancelledAt: new Date(), cancellationReason: reason })
    .where(and(eq(payments.requestId, id), isNull(payments.cancelledAt)))
    .returning();

  if (cancelled.length > 0) return toPayment(cancelled);

  const [existing] = await db
    .select({ id: payments.id })
    .from(payments)
    .where(eq(payments.requestId, id))
    .limit(1);

  throw new Error(
    existing ? "PAYMENT_ALREADY_CANCELLED" : "PAYMENT_NOT_FOUND"
  );
}

import { and, asc, eq, isNull, sql } from "drizzle-orm";

import { db } from "@/db";
import { charges, payments } from "@/db/schema";
import { allocatePayments } from "@/lib/allocate-payments";

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Every patient's balance, for a query on patients. Join `charged` and `paid`
 * with a left join to use `balanceDue`.
 */
export function balanceQuery() {
  const charged = db
    .select({
      patientId: charges.patientId,
      total: sql`sum(${charges.amount} - ${charges.discount})`.as("charged"),
    })
    .from(charges)
    .groupBy(charges.patientId)
    .as("charged_totals");

  const paid = db
    .select({
      patientId: payments.patientId,
      total: sql`sum(${payments.amount})`.as("paid"),
    })
    .from(payments)
    .where(isNull(payments.cancelledAt))
    .groupBy(payments.patientId)
    .as("paid_totals");

  // Zero when the patient paid in advance
  const balanceDue = sql`greatest(
    coalesce(${charged.total}, 0) - coalesce(${paid.total}, 0),
    0
  )`.mapWith(Number);

  return { charged, paid, balanceDue };
}

/** The order in which charges are cleared. */
export const oldestFirst = [
  asc(charges.chargeDate),
  asc(charges.createdAt),
  asc(charges.id),
];

/**
 * What one patient still owes, for checking a change before it is saved. Lock
 * the patient first, so that it can't change in between.
 */
export async function loadBalances(tx: Transaction, patientId: string) {
  const chargeList = await tx
    .select()
    .from(charges)
    .where(eq(charges.patientId, patientId))
    .orderBy(...oldestFirst);

  const paymentList = await tx
    .select({ chargeId: payments.chargeId, amount: payments.amount })
    .from(payments)
    .where(
      and(eq(payments.patientId, patientId), isNull(payments.cancelledAt))
    );

  return allocatePayments(chargeList, paymentList);
}

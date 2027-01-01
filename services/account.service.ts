import { and, asc, desc, eq, gt, inArray, isNull } from "drizzle-orm";

import { db } from "@/db";
import {
  appointmentTreatments,
  charges,
  patients,
  payments,
  treatments,
} from "@/db/schema";
import {
  allocatePayments,
  toPaise,
  toRupees,
} from "@/lib/allocate-payments";
import { daysBetween, todayInIndia } from "@/lib/days";
import type { GetDuesQuery } from "@/lib/validations/dues.schema";
import { balanceQuery, oldestFirst } from "@/services/balance.service";
import { groupPayments } from "@/services/payment.service";

/** What one patient owes and paid. Archived patients can still owe money. */
export async function getPatientAccount(patientId: string) {
  const [[patient], chargeList, paymentList, treatmentList] =
    await Promise.all([
      db
        .select({ id: patients.id })
        .from(patients)
        .where(eq(patients.id, patientId)),

      db
        .select({
          id: charges.id,
          appointmentId: charges.appointmentId,
          chargeDate: charges.chargeDate,
          amount: charges.amount,
          discount: charges.discount,
          note: charges.note,
          originalAmount: charges.originalAmount,
          adjustedAt: charges.adjustedAt,
          adjustmentReason: charges.adjustmentReason,
        })
        .from(charges)
        .where(eq(charges.patientId, patientId))
        .orderBy(...oldestFirst),

      db
        .select()
        .from(payments)
        .where(eq(payments.patientId, patientId))
        .orderBy(
          desc(payments.paymentDate),
          desc(payments.createdAt),
          asc(payments.requestId),
          asc(payments.mode)
        ),

      db
        .select({
          appointmentId: appointmentTreatments.appointmentId,
          name: treatments.name,
        })
        .from(charges)
        .innerJoin(
          appointmentTreatments,
          eq(appointmentTreatments.appointmentId, charges.appointmentId)
        )
        .innerJoin(
          treatments,
          eq(treatments.id, appointmentTreatments.treatmentId)
        )
        .where(eq(charges.patientId, patientId))
        .orderBy(asc(treatments.name)),
    ]);

  if (!patient) return null;

  const account = allocatePayments(
    chargeList,
    paymentList.filter((payment) => !payment.cancelledAt)
  );

  return {
    balanceDue: account.balanceDue,
    advance: account.advance,
    // Oldest first
    charges: account.charges.map((charge) => ({
      ...charge,
      originalAmount:
        charge.originalAmount === null ? null : Number(charge.originalAmount),
      treatments: treatmentList
        .filter(
          (treatment) => treatment.appointmentId === charge.appointmentId
        )
        .map((treatment) => treatment.name),
    })),
    // Newest first, with the cancelled ones
    payments: groupPayments(paymentList),
  };
}

/** Everyone who owes money, with the totals for the whole clinic. */
export async function getDues({ sort, page, limit }: GetDuesQuery) {
  const { charged, paid, balanceDue } = balanceQuery();

  // Archived patients are included, because they still owe the money
  const debtors = await db
    .select({
      id: patients.id,
      name: patients.name,
      phone: patients.phone,
      whatsappOptOut: patients.whatsappOptOut,
      isArchived: patients.isArchived,
    })
    .from(patients)
    .leftJoin(charged, eq(charged.patientId, patients.id))
    .leftJoin(paid, eq(paid.patientId, patients.id))
    .where(gt(balanceDue, 0));

  const ids = debtors.map((patient) => patient.id);

  const [chargeList, paymentList] = ids.length
    ? await Promise.all([
        db
          .select({
            id: charges.id,
            patientId: charges.patientId,
            chargeDate: charges.chargeDate,
            amount: charges.amount,
            discount: charges.discount,
          })
          .from(charges)
          .where(inArray(charges.patientId, ids))
          .orderBy(...oldestFirst),

        db
          .select({
            patientId: payments.patientId,
            chargeId: payments.chargeId,
            amount: payments.amount,
          })
          .from(payments)
          .where(
            and(
              inArray(payments.patientId, ids),
              isNull(payments.cancelledAt)
            )
          ),
      ])
    : [[], []];

  const chargesOf = groupByPatient(chargeList);
  const paymentsOf = groupByPatient(paymentList);
  const today = todayInIndia();

  const patientList = debtors.flatMap((patient) => {
    const account = allocatePayments(
      chargesOf.get(patient.id) ?? [],
      paymentsOf.get(patient.id) ?? []
    );
    const unpaid = account.charges.filter((charge) => charge.due > 0);

    // Paid in the moment between the queries
    if (unpaid.length === 0) return [];

    return {
      ...patient,
      balanceDue: account.balanceDue,
      unpaidVisits: unpaid.length,
      oldestDate: unpaid[0].chargeDate,
      oldestDays: daysBetween(unpaid[0].chargeDate, today),
    };
  });

  type Due = (typeof patientList)[number];
  const byName = (a: Due, b: Due) =>
    a.name.localeCompare(b.name, "en", { sensitivity: "base" }) ||
    a.id.localeCompare(b.id);
  const byAmount = (a: Due, b: Due) => b.balanceDue - a.balanceDue;
  const byOldest = (a: Due, b: Due) => b.oldestDays - a.oldestDays;

  patientList.sort(
    {
      name: byName,
      amount: (a: Due, b: Due) => byAmount(a, b) || byName(a, b),
      oldest: (a: Due, b: Due) =>
        byOldest(a, b) || byAmount(a, b) || byName(a, b),
    }[sort]
  );

  const total = patientList.length;
  const totalPages = Math.ceil(total / limit);
  // The last page is gone when its last patient has paid
  const shownPage = Math.min(page, Math.max(totalPages, 1));
  const totalDue = patientList.reduce(
    (sum, patient) => sum + toPaise(patient.balanceDue),
    0
  );

  return {
    summary: {
      totalDue: toRupees(totalDue),
      patients: total,
    },
    data: patientList.slice((shownPage - 1) * limit, shownPage * limit),
    pagination: {
      page: shownPage,
      limit,
      total,
      totalPages,
    },
  };
}

function groupByPatient<T extends { patientId: string }>(rows: T[]) {
  const groups = new Map<string, T[]>();

  for (const row of rows) {
    const group = groups.get(row.patientId);
    if (group) group.push(row);
    else groups.set(row.patientId, [row]);
  }

  return groups;
}

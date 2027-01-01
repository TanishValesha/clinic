import { and, eq, isNull } from "drizzle-orm";

import { db } from "@/db";
import { charges, patients, payments, type Charge } from "@/db/schema";
import {
  allocatePayments,
  toPaise,
  toRupees,
} from "@/lib/allocate-payments";
import type { CreateChargeInput } from "@/lib/validations/charge.schema";
import { oldestFirst } from "@/services/account.service";

const toCharge = ({ id, patientId, chargeDate, note, ...charge }: Charge) => ({
  id,
  patientId,
  appointmentId: charge.appointmentId,
  amount: Number(charge.amount),
  discount: Number(charge.discount),
  chargeDate,
  note,
});

/**
 * Adds an old due. Sending the same one again returns the saved due, with
 * `created` false.
 */
export async function createCharge(data: CreateChargeInput) {
  const row = {
    id: data.requestId,
    patientId: data.patientId,
    amount: data.amount.toFixed(2),
    chargeDate: data.chargeDate,
    note: data.note || null,
  };

  return await db.transaction(async (tx) => {
    // Locked, so a double-click waits here and then finds the first save
    const [patient] = await tx
      .select({ id: patients.id })
      .from(patients)
      .where(eq(patients.id, data.patientId))
      .for("update");

    if (!patient) {
      throw new Error("PATIENT_NOT_FOUND");
    }

    const [saved] = await tx
      .select()
      .from(charges)
      .where(eq(charges.id, row.id));

    if (saved) {
      const isSame =
        saved.appointmentId === null &&
        saved.patientId === row.patientId &&
        saved.amount === row.amount &&
        saved.chargeDate === row.chargeDate &&
        saved.note === row.note;

      if (!isSame) {
        throw new Error("CHARGE_ALREADY_SAVED");
      }

      return { charge: toCharge(saved), created: false };
    }

    const [added] = await tx.insert(charges).values(row).returning();

    return { charge: toCharge(added), created: true };
  });
}

/** Sets the discount on a charge. Zero removes it. */
export async function updateDiscount(id: string, discount: number) {
  return await db.transaction(async (tx) => {
    const [charge] = await tx
      .select({ patientId: charges.patientId })
      .from(charges)
      .where(eq(charges.id, id));

    if (!charge) {
      throw new Error("CHARGE_NOT_FOUND");
    }

    // Saving a payment takes the same lock, so what is left to pay can't
    // change before the discount is saved
    await tx
      .select({ id: patients.id })
      .from(patients)
      .where(eq(patients.id, charge.patientId))
      .for("update");

    const chargeList = await tx
      .select()
      .from(charges)
      .where(eq(charges.patientId, charge.patientId))
      .orderBy(...oldestFirst);

    const paymentList = await tx
      .select({ chargeId: payments.chargeId, amount: payments.amount })
      .from(payments)
      .where(
        and(
          eq(payments.patientId, charge.patientId),
          isNull(payments.cancelledAt)
        )
      );

    const current = allocatePayments(chargeList, paymentList).charges.find(
      (other) => other.id === id
    )!;

    // Only what hasn't been paid can be given as a discount
    const highest = toPaise(current.amount) - toPaise(current.paid);
    if (toPaise(discount) > highest) {
      throw new DiscountTooHighError(toRupees(highest));
    }

    const [updated] = await tx
      .update(charges)
      .set({ discount: discount.toFixed(2) })
      .where(eq(charges.id, id))
      .returning();

    return toCharge(updated);
  });
}

export class DiscountTooHighError extends Error {
  constructor(readonly highest: number) {
    super("DISCOUNT_TOO_HIGH");
  }
}

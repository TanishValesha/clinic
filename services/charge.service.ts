import { eq } from "drizzle-orm";

import { db } from "@/db";
import { appointments, charges, patients, type Charge } from "@/db/schema";
import { toPaise, toRupees } from "@/lib/allocate-payments";
import type {
  AddVisitChargeInput,
  CreateChargeInput,
  UpdateChargeInput,
} from "@/lib/validations/charge.schema";
import { loadBalances, type Transaction } from "@/services/balance.service";

const toCharge = ({ id, patientId, chargeDate, note, ...charge }: Charge) => ({
  id,
  patientId,
  appointmentId: charge.appointmentId,
  amount: Number(charge.amount),
  discount: Number(charge.discount),
  originalAmount:
    charge.originalAmount === null ? null : Number(charge.originalAmount),
  adjustedAt: charge.adjustedAt,
  adjustmentReason: charge.adjustmentReason,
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

/**
 * Adds the charge of a completed visit that has none, because it had no
 * treatments or was completed before charges were saved.
 */
export async function addVisitCharge(
  appointmentId: string,
  { amount, discount, reason }: AddVisitChargeInput
) {
  return await db.transaction(async (tx) => {
    const [visit] = await tx
      .select({
        patientId: appointments.patientId,
        status: appointments.status,
        day: appointments.appointmentDate,
      })
      .from(appointments)
      .where(eq(appointments.id, appointmentId));

    if (!visit) {
      throw new Error("APPOINTMENT_NOT_FOUND");
    }
    if (visit.status !== "COMPLETED") {
      throw new Error("VISIT_NOT_COMPLETED");
    }

    // Locked, so a double-click waits here and then finds the first save
    await lockPatient(tx, visit.patientId);

    const [saved] = await tx
      .select({ id: charges.id })
      .from(charges)
      .where(eq(charges.appointmentId, appointmentId));

    if (saved) {
      throw new Error("CHARGE_EXISTS");
    }

    const [added] = await tx
      .insert(charges)
      .values({
        patientId: visit.patientId,
        appointmentId,
        amount: amount.toFixed(2),
        discount: discount.toFixed(2),
        chargeDate: visit.day,
        originalAmount: "0",
        adjustedAt: new Date(),
        adjustmentReason: reason || null,
      })
      .returning();

    return toCharge(added);
  });
}

/**
 * Changes what a visit costs by hand, and keeps what it was before. Setting
 * the original amount again, without a discount, makes it unchanged.
 */
export async function updateCharge(
  id: string,
  { amount, discount, reason }: UpdateChargeInput
) {
  return await db.transaction(async (tx) => {
    const [found] = await tx
      .select({ patientId: charges.patientId })
      .from(charges)
      .where(eq(charges.id, id));

    if (!found) {
      throw new Error("CHARGE_NOT_FOUND");
    }

    // Saving a payment takes the same lock, so what is paid can't change
    // before this is saved
    await lockPatient(tx, found.patientId);

    const balances = await loadBalances(tx, found.patientId);
    const current = balances.charges.find((charge) => charge.id === id)!;
    const newAmount = amount ?? current.amount;

    // What is already paid can't be taken off
    const highest = toPaise(newAmount) - toPaise(current.paid);
    if (highest < 0) {
      throw new ChargeTooLowError(current.paid);
    }
    if (toPaise(discount) > highest) {
      throw new DiscountTooHighError(toRupees(highest));
    }

    const original = Number(current.originalAmount ?? current.amount);
    const isOriginal = toPaise(newAmount) === toPaise(original);
    const isUntouched = isOriginal && discount === 0;
    const newReason =
      reason === undefined ? current.adjustmentReason : reason || null;
    const isSame =
      toPaise(newAmount) === toPaise(current.amount) &&
      toPaise(discount) === toPaise(current.discount) &&
      newReason === current.adjustmentReason;

    const [updated] = await tx
      .update(charges)
      .set({
        amount: newAmount.toFixed(2),
        discount: discount.toFixed(2),
        originalAmount: isOriginal ? null : original.toFixed(2),
        adjustedAt: isUntouched
          ? null
          : isSame
            ? current.adjustedAt
            : new Date(),
        adjustmentReason: isUntouched ? null : newReason,
      })
      .where(eq(charges.id, id))
      .returning();

    return toCharge(updated);
  });
}

const lockPatient = (tx: Transaction, id: string) =>
  tx
    .select({ id: patients.id })
    .from(patients)
    .where(eq(patients.id, id))
    .for("update");

export class DiscountTooHighError extends Error {
  constructor(readonly highest: number) {
    super("DISCOUNT_TOO_HIGH");
  }
}

export class ChargeTooLowError extends Error {
  constructor(readonly paid: number) {
    super("CHARGE_TOO_LOW");
  }
}

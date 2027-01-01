/** Paise are whole numbers, so adding them up is always exact. */
export const toPaise = (rupees: string | number) =>
  Math.round(Number(rupees) * 100);

export const toRupees = (paise: number) => paise / 100;

interface Owed {
  id: string;
  amount: string;
  discount: string;
}

interface Paid {
  chargeId: string | null;
  amount: string;
}

/**
 * Works out what is still due on each of one patient's charges.
 *
 * A payment goes to the visit that was selected for it. Payments without one,
 * and anything above what the selected visit costs, clear the oldest unpaid
 * charge first. What is left after that is an advance.
 *
 * The charges have to be sorted oldest first, and cancelled payments left out.
 */
export function allocatePayments<T extends Owed>(
  charges: T[],
  payments: Paid[]
) {
  const selected = new Map<string, number>();
  let unassigned = 0;

  for (const { chargeId, amount } of payments) {
    if (chargeId) {
      selected.set(chargeId, (selected.get(chargeId) ?? 0) + toPaise(amount));
    } else {
      unassigned += toPaise(amount);
    }
  }

  const settled = charges.map((charge) => {
    const total = toPaise(charge.amount) - toPaise(charge.discount);
    const received = selected.get(charge.id) ?? 0;
    const paid = Math.min(received, total);
    unassigned += received - paid;

    return { charge, total, paid };
  });

  let due = 0;
  const allocated = settled.map(({ charge, total, paid }) => {
    const extra = Math.min(unassigned, total - paid);
    unassigned -= extra;
    due += total - paid - extra;

    return {
      ...charge,
      amount: Number(charge.amount),
      discount: Number(charge.discount),
      paid: toRupees(paid + extra),
      due: toRupees(total - paid - extra),
    };
  });

  return {
    charges: allocated,
    balanceDue: toRupees(due),
    advance: toRupees(unassigned),
  };
}

import { todayInIndia } from "@/lib/days";
import { visitDate } from "@/lib/patient-visits";
import type { Charge } from "@/lib/payments";

export interface VisitOption {
  /** The charge, or empty for all visits. */
  id: string;
  title: string;
  detail: string;
  due: number;
}

/** What can be paid for: every unpaid visit, and all of them together. */
export function visitOptions(
  balanceDue: number,
  charges: Charge[]
): VisitOption[] {
  const today = todayInIndia();
  const visits = charges
    .filter((charge) => charge.due > 0)
    .map((charge) => ({
      id: charge.id,
      title: visitDate(charge.chargeDate, today),
      detail:
        charge.treatments.join(", ") ||
        charge.note ||
        (charge.appointmentId ? "Treatment not recorded" : "Old due"),
      due: charge.due,
    }));

  if (visits.length === 1) return visits;
  return [
    {
      id: "",
      title: "All pending visits",
      detail: "Clears the oldest visit first",
      due: balanceDue,
    },
    ...visits,
  ];
}

/** The chosen visit. One that was paid meanwhile becomes the first choice. */
export const optionFor = (options: VisitOption[], id: string) =>
  options.find((option) => option.id === id) ?? options[0];

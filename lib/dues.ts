import { ApiError } from "@/lib/patients";
import type { Charge } from "@/lib/payments";

export const DUES_PER_PAGE = 20;

export type DuesSort = "amount" | "oldest" | "name";

/** What one patient owes. */
export interface Due {
  id: string;
  name: string;
  phone: string;
  isArchived: boolean;
  whatsappOptOut: boolean;
  balanceDue: number;
  unpaidVisits: number;
}

export interface DuesPage {
  /** Of every patient, not only the ones on this page. */
  summary: { totalDue: number; patients: number };
  rows: Due[];
  /** Lower than asked for when there are fewer pages by now. */
  page: number;
}

async function load(query: Record<string, string>, signal?: AbortSignal) {
  const response = await fetch(`/api/dues?${new URLSearchParams(query)}`, {
    signal,
  });
  if (!response.ok) {
    throw new ApiError("Failed to load the dues", response.status);
  }

  return response.json();
}

export async function fetchDues(
  { sort, page }: { sort: DuesSort; page: number },
  signal: AbortSignal
): Promise<DuesPage> {
  const { summary, data, pagination } = await load(
    { sort, page: String(page), limit: String(DUES_PER_PAGE) },
    signal
  );

  return { summary, rows: data, page: pagination.page };
}

/** How many patients owe money, including archived ones. */
export const fetchDuesCount = async (): Promise<number> =>
  (await load({ limit: "1" })).summary.patients;

/**
 * The unpaid visits in the order they are paid, and the paid ones with the
 * latest first. Visits that cost nothing are left out.
 */
export function visitsToShow(charges: Charge[]) {
  return {
    unpaid: charges.filter(({ due }) => due > 0),
    paid: charges.filter(({ due, paid }) => due === 0 && paid > 0).reverse(),
  };
}

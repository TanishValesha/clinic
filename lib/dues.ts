import { shortDate } from "@/lib/days";
import { ApiError } from "@/lib/patients";

export const DUES_PER_PAGE = 20;

/** Older dues than this are marked. */
const LATE_AFTER_DAYS = 30;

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
  /** YYYY-MM-DD */
  oldestDate: string;
  oldestDays: number;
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

/** "2 visits · oldest 24 Sep 2026" */
export const describeUnpaid = ({ unpaidVisits, oldestDate }: Due) =>
  `${unpaidVisits} ${unpaidVisits === 1 ? "visit" : "visits"} · oldest ${shortDate(oldestDate)}`;

/** "today", "1 day" or "18 days" */
export function describeAge(days: number) {
  if (days <= 0) return "today";
  return days === 1 ? "1 day" : `${days} days`;
}

export const isLate = (days: number) => days > LATE_AFTER_DAYS;

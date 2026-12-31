import { todayInIndia } from "@/lib/days";
import type {
  CreatePatientInput,
  UpdatePatientInput,
} from "@/lib/validations/patient.schema";

export const PATIENTS_PER_PAGE = 10;

export type PatientTab = "all" | "dues" | "optedOut";
export type PatientSort = "name" | "lastVisit" | "balance";

export interface PatientRow {
  id: string;
  name: string;
  phone: string;
  whatsappOptOut: boolean;
  /** YYYY-MM-DD, or null if never visited. The API doesn't send this yet. */
  lastVisit?: string | null;
  /** Rupees. The API doesn't send this yet. */
  balanceDue?: number;
}

export interface PatientQuery {
  tab: PatientTab;
  search: string;
  page: number;
  sort: { by: PatientSort; order: "asc" | "desc" } | null;
}

export interface PatientPage {
  rows: PatientRow[];
  total: number;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }
}

/** Sorts the API supports. Add the others here once the API has them. */
const sortParams: Partial<Record<PatientSort, string>> = { name: "name" };

export const canSortBy = (sort: PatientSort) => sort in sortParams;

/** "96550 44651" and "+91 96550" have to match the digits we store. */
function normaliseSearch(search: string) {
  const text = search.trim();

  return /^\+?[\d\s-]+$/.test(text)
    ? text.replace(/^\+91/, "").replace(/\D/g, "")
    : text;
}

async function requestPage(
  { search, sort }: PatientQuery,
  page: number,
  limit: number,
  signal: AbortSignal
): Promise<PatientPage> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  const text = normaliseSearch(search);
  if (text) params.set("search", text);

  const sortBy = sort && sortParams[sort.by];
  if (sortBy) {
    params.set("sortBy", sortBy);
    params.set("order", sort.order);
  }

  const response = await fetch(`/api/patient?${params}`, { signal });
  if (!response.ok) {
    throw new ApiError("Failed to load patients", response.status);
  }

  const body = await response.json();
  return { rows: body.data, total: body.pagination.total };
}

export async function fetchPatients(
  query: PatientQuery,
  signal: AbortSignal
): Promise<PatientPage> {
  // There is no billing data yet, so there is nobody to list
  if (query.tab === "dues") return { rows: [], total: 0 };

  if (query.tab === "all") {
    return requestPage(query, query.page, PATIENTS_PER_PAGE, signal);
  }

  // The API can't filter by opt-out yet, so read every page and filter here
  const all: PatientRow[] = [];
  for (let page = 1; ; page++) {
    const { rows, total } = await requestPage(query, page, 100, signal);
    all.push(...rows);
    if (rows.length === 0 || all.length >= total) break;
  }

  const optedOut = all.filter((patient) => patient.whatsappOptOut);
  const start = (query.page - 1) * PATIENTS_PER_PAGE;

  return {
    rows: optedOut.slice(start, start + PATIENTS_PER_PAGE),
    total: optedOut.length,
  };
}

/** The patients who were added since a day, YYYY-MM-DD in India. */
export async function fetchPatientsAddedSince(
  day: string,
  signal: AbortSignal
): Promise<string[]> {
  const start = Date.parse(`${day}T00:00:00+05:30`);
  const added: string[] = [];

  for (let page = 1; ; page++) {
    const params = new URLSearchParams({
      page: String(page),
      limit: "100",
      sortBy: "createdAt",
      order: "desc",
    });
    const response = await fetch(`/api/patient?${params}`, { signal });
    if (!response.ok) {
      throw new ApiError("Failed to load new patients", response.status);
    }

    const { data, pagination } = await response.json();
    for (const { id, createdAt } of data) {
      if (Date.parse(createdAt) < start) return added;
      added.push(id);
    }
    if (page >= pagination.totalPages) return added;
  }
}

async function send(method: "POST" | "PATCH", path: string, input: object) {
  const response = await fetch(`/api/patient${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(body?.message ?? "Request failed", response.status);
  }

  return body.data;
}

export const createPatient = (
  input: CreatePatientInput
): Promise<PatientRow> => send("POST", "", input);

export const updatePatient = (
  id: string,
  input: UpdatePatientInput
): Promise<PatientRecord> =>
  send("PATCH", `/${encodeURIComponent(id)}`, input);

export interface PatientRecord {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  locality: string | null;
  gender: CreatePatientInput["gender"] | null;
  /** YYYY-MM-DD */
  birthdate: string | null;
  bloodGroup: string | null;
  allergies: string | null;
  medicalHistory: string[] | null;
  currentMeds: string | null;
  medicalNotes: string | null;
  whatsappOptOut: boolean;
}

export async function fetchPatient(
  id: string,
  signal: AbortSignal
): Promise<PatientRecord> {
  const response = await fetch(`/api/patient/${encodeURIComponent(id)}`, {
    signal,
  });
  if (!response.ok) {
    throw new ApiError("Failed to load the patient", response.status);
  }

  return (await response.json()).data;
}

/** "34 years", from a YYYY-MM-DD date of birth. */
export function formatAge(birthdate: string) {
  const today = todayInIndia();
  const hadBirthday = today.slice(5) >= birthdate.slice(5);
  const years =
    Number(today.slice(0, 4)) -
    Number(birthdate.slice(0, 4)) -
    (hadBirthday ? 0 : 1);

  if (years < 1) return "Under 1 year";
  return years === 1 ? "1 year" : `${years} years`;
}

export function initials(name: string) {
  const words = name.trim().split(/\s+/);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;

  return picked.map((word) => word.charAt(0).toUpperCase()).join("");
}

export function formatPhone(phone: string) {
  return phone.replace(/^(\d{5})(\d{5})$/, "$1 $2");
}

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  // "₹2,500" and "₹2,500.50", but never "₹2,500.5"
  trailingZeroDisplay: "stripIfInteger",
});

export const formatRupees = (amount: number) => rupees.format(amount);

export function formatLastVisit(date: string) {
  const day = Date.parse(`${date}T00:00:00Z`);
  const daysAgo =
    (Date.parse(`${todayInIndia()}T00:00:00Z`) - day) / 86_400_000;

  if (daysAgo === 0) return "Today";
  if (daysAgo === 1) return "Yesterday";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(day);
}

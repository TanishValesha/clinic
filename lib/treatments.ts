import { ApiError } from "@/lib/patients";

export interface Treatment {
  id: string;
  name: string;
  /** Rupees, such as "2500.00" */
  price: string;
}

/** The treatments on offer, by name. */
export async function fetchTreatments(
  signal: AbortSignal
): Promise<Treatment[]> {
  const response = await fetch("/api/treatment", { signal });
  if (!response.ok) {
    throw new ApiError("Failed to load treatments", response.status);
  }

  return (await response.json()).data;
}

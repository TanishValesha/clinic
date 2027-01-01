import { z } from "zod";

import { todayInIndia } from "@/lib/days";

export const rupeesSchema = z
  .number()
  .min(0, "Amount can't be negative")
  .max(99999999.99)
  .multipleOf(0.01, "Amount can have at most two decimal places");

/** A day that isn't in the future, in India. */
export const pastDaySchema = z.iso
  .date()
  .refine((day) => day <= todayInIndia(), "Date can't be in the future");

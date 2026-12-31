import { z } from "zod";

import { dateTimeProblems } from "@/lib/validations/booking-form.schema";

export const rescheduleFormSchema = z
  .object({
    date: z.string(),
    /** HH:mm, or what was typed if it can't be read as a time. */
    time: z.string(),
  })
  .check((context) => {
    // Walk-ins too: a new time is always still to come
    const chosen = { ...context.value, isWalkIn: false };

    for (const { path, message } of dateTimeProblems(chosen)) {
      context.issues.push({
        code: "custom",
        input: context.value[path],
        path: [path],
        message,
      });
    }
  });

export type RescheduleFormValues = z.infer<typeof rescheduleFormSchema>;

import { z } from "zod";

export const getDuesQuerySchema = z.object({
  // Highest amount, oldest due, or A–Z
  sort: z.enum(["amount", "oldest", "name"]).default("amount"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type GetDuesQuery = z.infer<typeof getDuesQuerySchema>;

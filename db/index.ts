import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not defined");
}

const client = postgres(connectionString, {
  prepare: false,
  max: 5,
  // One query at a time per connection. Supabase's transaction pooler (port
  // 6543) can hang when several are sent without waiting for the answers
  max_pipeline: 1,
});

export const db = drizzle(client);
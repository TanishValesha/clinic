import {
  pgTable,
  uuid,
  date,
  numeric,
  text,
  timestamp,
  index,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

import { appointments } from "./appointment";
import { patients } from "./patient";

// What a patient owes. Balances are worked out from charges and payments,
// and are never stored.
export const charges = pgTable(
  "charges",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id),

    // Empty for old dues that were entered by hand. Unique, so a visit can
    // only be charged once.
    appointmentId: uuid("appointment_id")
      .unique()
      .references(() => appointments.id),

    // Before the discount
    amount: numeric("amount", {
      precision: 12,
      scale: 2,
    }).notNull(),

    discount: numeric("discount", {
      precision: 12,
      scale: 2,
    })
      .notNull()
      .default("0"),

    // What the amount was before it was changed by hand, or 0 when the visit
    // had no charge and it was added by hand. Empty when it is unchanged.
    originalAmount: numeric("original_amount", {
      precision: 12,
      scale: 2,
    }),

    // When the amount or the discount was last changed by hand, and why
    adjustedAt: timestamp("adjusted_at", {
      withTimezone: true,
    }),

    adjustmentReason: text("adjustment_reason"),

    // The day of the visit. The age of a due is counted from here.
    chargeDate: date("charge_date", {
      mode: "string",
    }).notNull(),

    note: text("note"),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).notNull().defaultNow().$onUpdate(() => new Date()),
  },
  (table) => [
    index("charges_patient_id_index").on(table.patientId),
    check("charges_amount_positive", sql`${table.amount} > 0`),
    check("charges_original_not_negative", sql`${table.originalAmount} >= 0`),
    check(
      "charges_discount_within_amount",
      sql`${table.discount} >= 0 AND ${table.discount} <= ${table.amount}`
    ),
  ]
);

export type Charge = typeof charges.$inferSelect;
export type NewCharge = typeof charges.$inferInsert;

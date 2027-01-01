import {
  pgTable,
  pgEnum,
  uuid,
  date,
  numeric,
  text,
  timestamp,
  index,
  unique,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

import { charges } from "./charge";
import { patients } from "./patient";

export const paymentModeEnum = pgEnum("payment_mode", [
  "UPI",
  "CASH",
  "CARD",
  "BANK",
]);

// What a patient paid. A wrong payment is cancelled, never deleted.
export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Sent by the form, one per save. Cash + UPI is two rows that share it.
    // Unique with the mode, so saving twice can't record a payment twice.
    requestId: uuid("request_id").notNull(),

    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id),

    // The visit that was selected. Empty when none was, and then the oldest
    // unpaid charge is cleared first.
    chargeId: uuid("charge_id").references(() => charges.id),

    amount: numeric("amount", {
      precision: 12,
      scale: 2,
    }).notNull(),

    mode: paymentModeEnum("mode").notNull(),

    paymentDate: date("payment_date", {
      mode: "string",
    }).notNull(),

    note: text("note"),

    // Empty unless the payment was cancelled
    cancelledAt: timestamp("cancelled_at", {
      withTimezone: true,
    }),

    cancellationReason: text("cancellation_reason"),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    unique("payments_request_id_mode_unique").on(
      table.requestId,
      table.mode
    ),
    index("payments_patient_id_index").on(table.patientId),
    index("payments_payment_date_index").on(table.paymentDate),
    check("payments_amount_positive", sql`${table.amount} > 0`),
    check(
      "payments_cancelled_with_reason",
      sql`(${table.cancelledAt} IS NULL) = (${table.cancellationReason} IS NULL)`
    ),
  ]
);

export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;

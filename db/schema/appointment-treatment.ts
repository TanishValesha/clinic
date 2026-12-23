import {
  pgTable,
  uuid,
  numeric,
  unique,
  timestamp,
} from "drizzle-orm/pg-core";

import { appointments } from "./appointment";
import { treatments } from "./treatment";

export const appointmentTreatments = pgTable(
  "appointment_treatments",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    appointmentId: uuid("appointment_id")
      .notNull()
      .references(() => appointments.id, {
        onDelete: "cascade",
      }),

    treatmentId: uuid("treatment_id")
      .notNull()
      .references(() => treatments.id),

    price: numeric("price", {
      precision: 10,
      scale: 2,
    }).notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    unique().on(table.appointmentId, table.treatmentId),
  ]
);

export type AppointmentTreatment =
  typeof appointmentTreatments.$inferSelect;

export type NewAppointmentTreatment =
  typeof appointmentTreatments.$inferInsert;
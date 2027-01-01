import {
  pgTable,
  pgEnum,
  uuid,
  date,
  time,
  text,
  boolean,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { patients } from "./patient";
import { sql } from "drizzle-orm";

export const appointmentStatusEnum = pgEnum(
  "appointment_status",
  [
    "SCHEDULED",
    "ARRIVED",
    "COMPLETED",
    "CANCELLED",
    "NO_SHOW",
  ]
);

export const appointments = pgTable("appointments", {
  id: uuid("id").defaultRandom().primaryKey(),

  patientId: uuid("patient_id")
    .notNull()
    .references(() => patients.id),

  appointmentDate: date("appointment_date", {
    mode: "string",
  }).notNull(),

  appointmentTime: time("appointment_time").notNull(),

  status: appointmentStatusEnum("status")
    .notNull()
    .default("SCHEDULED"),

  additionalNotes: text("additional_notes"),

  isWalkIn: boolean("is_walk_in")
    .notNull()
    .default(false),

  isOnline: boolean("is_online")
    .notNull()
    .default(false),

  cancellationReason: text("cancellation_reason"),

  // How the visit went. Only for completed visits, and can be changed later
  completionRemark: text("completion_remark"),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  }).notNull().defaultNow(),

  updatedAt: timestamp("updated_at", {
    withTimezone: true,
  }).notNull().defaultNow().$onUpdate(() => new Date()),
},
 (table) => [
    uniqueIndex("appointments_active_slot_unique")
      .on(table.appointmentDate, table.appointmentTime)
      .where(sql`${table.status} IN ('SCHEDULED', 'ARRIVED')`),
  ]

);

export type Appointment = typeof appointments.$inferSelect;
export type NewAppointment = typeof appointments.$inferInsert;
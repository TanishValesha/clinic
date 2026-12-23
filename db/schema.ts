
import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  date,
} from "drizzle-orm/pg-core";

// Enums
export const genderEnum = pgEnum("gender", [
  "MALE",
  "FEMALE",
  "OTHER",
]);

export const bloodGroupEnum = pgEnum("blood_group", [
  "A_POS",
  "A_NEG",
  "B_POS",
  "B_NEG",
  "AB_POS",
  "AB_NEG",
  "O_POS",
  "O_NEG",
]);

export const medicalConditionEnum = pgEnum("medical_condition", [
  "BP",
  "DIABETES",
  "THYROID",
  "ASTHMA",
  "HEART_DISEASE",
  "PCOS",
  "KELOID_TENDENCY",
  "OTHER",
]);

// Patient table
export const patients = pgTable("patients", {
  id: uuid("id").defaultRandom().primaryKey(),

  name: varchar("name", { length: 255 }).notNull(),

  phone: varchar("phone", { length: 10 })
    .notNull()
    .unique(),

  email: varchar("email", { length: 255 }),

  gender: genderEnum("gender").notNull(),

  birthdate: date("birthdate", {
    mode: "string",
  }),

  bloodGroup: bloodGroupEnum("blood_group"),

  locality: varchar("locality", { length: 255 }),

  medicalNotes: text("medical_notes"),

  allergies: text("allergies"),

  medicalHistory: medicalConditionEnum("medical_history")
    .array()
    .notNull()
    .default([]),

  currentMeds: text("current_meds"),

  whatsappOptOut: boolean("whatsapp_opt_out")
    .notNull()
    .default(false),

  isArchived: boolean("is_archived")
  .notNull()
  .default(false),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  })
    .notNull()
    .defaultNow(),

  updatedAt: timestamp("updated_at", {
    withTimezone: true,
  })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

// Type inference
export type Patient = typeof patients.$inferSelect;
export type NewPatient = typeof patients.$inferInsert;

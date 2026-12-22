CREATE TYPE "public"."blood_group" AS ENUM('A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG');--> statement-breakpoint
CREATE TYPE "public"."gender" AS ENUM('MALE', 'FEMALE', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."medical_condition" AS ENUM('BP', 'DIABETES', 'THYROID', 'ASTHMA', 'HEART_DISEASE', 'PCOS', 'KELOID_TENDENCY', 'OTHER');--> statement-breakpoint
CREATE TABLE "patients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"phone" varchar(20) NOT NULL,
	"email" varchar(255),
	"gender" "gender" NOT NULL,
	"birthdate" date,
	"blood_group" "blood_group",
	"locality" varchar(255),
	"medical_notes" text,
	"allergies" text,
	"medical_history" "medical_condition"[] DEFAULT '{}' NOT NULL,
	"current_meds" text,
	"whatsapp_opt_out" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "patients_phone_unique" UNIQUE("phone")
);

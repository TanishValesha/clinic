ALTER TABLE "patients" ALTER COLUMN "phone" SET DATA TYPE varchar(10);--> statement-breakpoint
ALTER TABLE "patients" ADD COLUMN "is_archived" boolean DEFAULT false NOT NULL;
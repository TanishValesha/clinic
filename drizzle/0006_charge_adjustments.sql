ALTER TABLE "charges" ADD COLUMN "original_amount" numeric(12, 2);--> statement-breakpoint
ALTER TABLE "charges" ADD COLUMN "adjusted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "charges" ADD COLUMN "adjustment_reason" text;--> statement-breakpoint
ALTER TABLE "charges" ADD CONSTRAINT "charges_original_not_negative" CHECK ("charges"."original_amount" >= 0);
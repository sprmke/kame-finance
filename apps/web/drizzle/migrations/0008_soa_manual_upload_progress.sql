CREATE TABLE IF NOT EXISTS "soa_manual_upload_progress" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"status" varchar(16) DEFAULT 'running' NOT NULL,
	"progress" integer DEFAULT 0 NOT NULL,
	"steps" jsonb NOT NULL,
	"detail" text,
	"error" text,
	"item_index" integer DEFAULT 1 NOT NULL,
	"item_total" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "soa_manual_upload_progress" ADD CONSTRAINT "soa_manual_upload_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "soa_manual_upload_progress_user_idx" ON "soa_manual_upload_progress" USING btree ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "soa_manual_upload_progress_updated_idx" ON "soa_manual_upload_progress" USING btree ("updated_at");

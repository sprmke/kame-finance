CREATE TABLE IF NOT EXISTS "agent_soa_ingests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"gmail_message_id" varchar(128) NOT NULL,
	"content_hash" varchar(64) NOT NULL,
	"claim_id" uuid NOT NULL,
	"claimed_at" timestamp DEFAULT now() NOT NULL,
	"saved_at" timestamp,
	"statement_id" uuid,
	CONSTRAINT "agent_soa_ingests_file_unique" UNIQUE("user_id","gmail_message_id","content_hash")
);
--> statement-breakpoint
ALTER TABLE "agent_soa_ingests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "agent_soa_ingests" ADD CONSTRAINT "agent_soa_ingests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "agent_soa_ingests" ADD CONSTRAINT "agent_soa_ingests_statement_id_soa_statements_id_fk" FOREIGN KEY ("statement_id") REFERENCES "public"."soa_statements"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "agent_soa_ingests_statement_idx" ON "agent_soa_ingests" USING btree ("statement_id");

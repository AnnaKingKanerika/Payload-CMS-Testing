import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "forms_blocks_phone" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar DEFAULT 'phone' NOT NULL,
  	"label" varchar,
  	"width" numeric,
  	"required" boolean,
  	"default_value" varchar,
  	"placeholder" varchar DEFAULT 'Enter your phone number',
  	"block_name" varchar
  );
  
  CREATE TABLE "forms_blocks_honeypot" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar DEFAULT 'website_url' NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "integrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"recaptcha_enabled" boolean DEFAULT true,
  	"recaptcha_site_key" varchar,
  	"recaptcha_secret_key_encrypted" varchar,
  	"recaptcha_has_secret_key" boolean DEFAULT false,
  	"recaptcha_min_score" numeric DEFAULT 0.5,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "forms_blocks_phone" ADD CONSTRAINT "forms_blocks_phone_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."forms"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "forms_blocks_honeypot" ADD CONSTRAINT "forms_blocks_honeypot_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."forms"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "forms_blocks_phone_order_idx" ON "forms_blocks_phone" USING btree ("_order");
  CREATE INDEX "forms_blocks_phone_parent_id_idx" ON "forms_blocks_phone" USING btree ("_parent_id");
  CREATE INDEX "forms_blocks_phone_path_idx" ON "forms_blocks_phone" USING btree ("_path");
  CREATE INDEX "forms_blocks_honeypot_order_idx" ON "forms_blocks_honeypot" USING btree ("_order");
  CREATE INDEX "forms_blocks_honeypot_parent_id_idx" ON "forms_blocks_honeypot" USING btree ("_parent_id");
  CREATE INDEX "forms_blocks_honeypot_path_idx" ON "forms_blocks_honeypot" USING btree ("_path");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "forms_blocks_phone" CASCADE;
  DROP TABLE "forms_blocks_honeypot" CASCADE;
  DROP TABLE "integrations" CASCADE;`)
}

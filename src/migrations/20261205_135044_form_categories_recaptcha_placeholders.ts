import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "form_categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"description" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "forms_blocks_country" ADD COLUMN "placeholder" varchar;
  ALTER TABLE "forms_blocks_email" ADD COLUMN "placeholder" varchar;
  ALTER TABLE "forms_blocks_number" ADD COLUMN "placeholder" varchar;
  ALTER TABLE "forms_blocks_state" ADD COLUMN "placeholder" varchar;
  ALTER TABLE "forms_blocks_text" ADD COLUMN "placeholder" varchar;
  ALTER TABLE "forms_blocks_textarea" ADD COLUMN "placeholder" varchar;
  ALTER TABLE "forms_blocks_date" ADD COLUMN "placeholder" varchar;
  ALTER TABLE "forms" ADD COLUMN "category_id" integer;
  ALTER TABLE "forms" ADD COLUMN "recaptcha" boolean DEFAULT true;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "form_categories_id" integer;
  CREATE UNIQUE INDEX "form_categories_name_idx" ON "form_categories" USING btree ("name");
  CREATE INDEX "form_categories_updated_at_idx" ON "form_categories" USING btree ("updated_at");
  CREATE INDEX "form_categories_created_at_idx" ON "form_categories" USING btree ("created_at");
  ALTER TABLE "forms" ADD CONSTRAINT "forms_category_id_form_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."form_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_form_categories_fk" FOREIGN KEY ("form_categories_id") REFERENCES "public"."form_categories"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "forms_category_idx" ON "forms" USING btree ("category_id");
  CREATE INDEX "payload_locked_documents_rels_form_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("form_categories_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "form_categories" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "form_categories" CASCADE;
  ALTER TABLE "forms" DROP CONSTRAINT "forms_category_id_form_categories_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_form_categories_fk";
  
  DROP INDEX "forms_category_idx";
  DROP INDEX "payload_locked_documents_rels_form_categories_id_idx";
  ALTER TABLE "forms_blocks_country" DROP COLUMN "placeholder";
  ALTER TABLE "forms_blocks_email" DROP COLUMN "placeholder";
  ALTER TABLE "forms_blocks_number" DROP COLUMN "placeholder";
  ALTER TABLE "forms_blocks_state" DROP COLUMN "placeholder";
  ALTER TABLE "forms_blocks_text" DROP COLUMN "placeholder";
  ALTER TABLE "forms_blocks_textarea" DROP COLUMN "placeholder";
  ALTER TABLE "forms_blocks_date" DROP COLUMN "placeholder";
  ALTER TABLE "forms" DROP COLUMN "category_id";
  ALTER TABLE "forms" DROP COLUMN "recaptcha";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "form_categories_id";`)
}

import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_forms_admin_email_metadata" AS ENUM('date', 'time', 'page_url');
  CREATE TABLE "forms_admin_email_metadata" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_forms_admin_email_metadata",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "forms" ADD COLUMN "customer_email_enabled" boolean DEFAULT false;
  ALTER TABLE "forms" ADD COLUMN "customer_email_to" varchar DEFAULT '{{email}}';
  ALTER TABLE "forms" ADD COLUMN "customer_email_reply_to" varchar DEFAULT 'marketing@kanerika.com';
  ALTER TABLE "forms" ADD COLUMN "customer_email_cc" varchar;
  ALTER TABLE "forms" ADD COLUMN "customer_email_bcc" varchar;
  ALTER TABLE "forms" ADD COLUMN "customer_email_subject" varchar DEFAULT 'Thank You for Reaching out to Kanerika';
  ALTER TABLE "forms" ADD COLUMN "customer_email_message" varchar DEFAULT ('Hello {{name}},' || chr(10) || '' || chr(10) || 'Thank you for getting in touch with us! We’ve received your query and our team is reviewing it. You can expect a response shortly.' || chr(10) || '' || chr(10) || 'We look forward to connecting with you!' || chr(10) || '' || chr(10) || 'Best regards,' || chr(10) || 'Team Kanerika');
  ALTER TABLE "forms" ADD COLUMN "admin_email_to" varchar;
  ALTER TABLE "forms" ADD COLUMN "admin_email_reply_to" varchar;
  ALTER TABLE "forms" ADD COLUMN "admin_email_cc" varchar;
  ALTER TABLE "forms" ADD COLUMN "admin_email_bcc" varchar;
  ALTER TABLE "forms" ADD COLUMN "admin_email_subject" varchar;
  ALTER TABLE "forms" ADD COLUMN "admin_email_message" varchar;
  ALTER TABLE "forms_admin_email_metadata" ADD CONSTRAINT "forms_admin_email_metadata_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."forms"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "forms_admin_email_metadata_order_idx" ON "forms_admin_email_metadata" USING btree ("order");
  CREATE INDEX "forms_admin_email_metadata_parent_idx" ON "forms_admin_email_metadata" USING btree ("parent_id");`)
  // Existing forms keep the date, time and page link under their team email, as before.
  await db.execute(sql`
  INSERT INTO "forms_admin_email_metadata" ("order", "parent_id", "value")
  SELECT o.ord, f.id, o.val::"enum_forms_admin_email_metadata"
  FROM "forms" f CROSS JOIN (VALUES (1, 'date'), (2, 'time'), (3, 'page_url')) AS o(ord, val);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "forms_admin_email_metadata" CASCADE;
  ALTER TABLE "forms" DROP COLUMN "customer_email_enabled";
  ALTER TABLE "forms" DROP COLUMN "customer_email_to";
  ALTER TABLE "forms" DROP COLUMN "customer_email_reply_to";
  ALTER TABLE "forms" DROP COLUMN "customer_email_cc";
  ALTER TABLE "forms" DROP COLUMN "customer_email_bcc";
  ALTER TABLE "forms" DROP COLUMN "customer_email_subject";
  ALTER TABLE "forms" DROP COLUMN "customer_email_message";
  ALTER TABLE "forms" DROP COLUMN "admin_email_to";
  ALTER TABLE "forms" DROP COLUMN "admin_email_reply_to";
  ALTER TABLE "forms" DROP COLUMN "admin_email_cc";
  ALTER TABLE "forms" DROP COLUMN "admin_email_bcc";
  ALTER TABLE "forms" DROP COLUMN "admin_email_subject";
  ALTER TABLE "forms" DROP COLUMN "admin_email_message";
  DROP TYPE "public"."enum_forms_admin_email_metadata";`)
}

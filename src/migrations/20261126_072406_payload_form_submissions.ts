import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "form_entries" ADD COLUMN "name" varchar;
  ALTER TABLE "form_entries" ADD COLUMN "email" varchar;
  ALTER TABLE "form_entries" ADD COLUMN "page" varchar;
  ALTER TABLE "form_entries" ADD COLUMN "page_url" varchar;
  ALTER TABLE "form_entries" ADD COLUMN "tracking_utm_source" varchar;
  ALTER TABLE "form_entries" ADD COLUMN "tracking_utm_medium" varchar;
  ALTER TABLE "form_entries" ADD COLUMN "tracking_utm_campaign" varchar;
  ALTER TABLE "form_entries" ADD COLUMN "tracking_utm_term" varchar;
  ALTER TABLE "form_entries" ADD COLUMN "tracking_utm_content" varchar;
  ALTER TABLE "form_entries" ADD COLUMN "tracking_gclid" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "form_entries" DROP COLUMN "name";
  ALTER TABLE "form_entries" DROP COLUMN "email";
  ALTER TABLE "form_entries" DROP COLUMN "page";
  ALTER TABLE "form_entries" DROP COLUMN "page_url";
  ALTER TABLE "form_entries" DROP COLUMN "tracking_utm_source";
  ALTER TABLE "form_entries" DROP COLUMN "tracking_utm_medium";
  ALTER TABLE "form_entries" DROP COLUMN "tracking_utm_campaign";
  ALTER TABLE "form_entries" DROP COLUMN "tracking_utm_term";
  ALTER TABLE "form_entries" DROP COLUMN "tracking_utm_content";
  ALTER TABLE "form_entries" DROP COLUMN "tracking_gclid";`)
}

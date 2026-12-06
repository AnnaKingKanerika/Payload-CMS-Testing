import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "form_entries" ALTER COLUMN "form_id" DROP NOT NULL;
  ALTER TABLE "form_entries" ADD COLUMN "form_name" varchar;
  CREATE INDEX "form_entries_form_name_idx" ON "form_entries" USING btree ("form_name");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "form_entries_form_name_idx";
  ALTER TABLE "form_entries" ALTER COLUMN "form_id" SET NOT NULL;
  ALTER TABLE "form_entries" DROP COLUMN "form_name";`)
}

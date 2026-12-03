import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "checklists" DROP COLUMN "checklist_download_link";
  ALTER TABLE "_checklists_v" DROP COLUMN "version_checklist_download_link";
  ALTER TABLE "data_sheets" DROP COLUMN "datasheet_download_link";
  ALTER TABLE "_data_sheets_v" DROP COLUMN "version_datasheet_download_link";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "checklists" ADD COLUMN "checklist_download_link" varchar;
  ALTER TABLE "_checklists_v" ADD COLUMN "version_checklist_download_link" varchar;
  ALTER TABLE "data_sheets" ADD COLUMN "datasheet_download_link" varchar;
  ALTER TABLE "_data_sheets_v" ADD COLUMN "version_datasheet_download_link" varchar;`)
}

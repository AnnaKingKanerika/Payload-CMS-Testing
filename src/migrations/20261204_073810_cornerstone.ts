import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "posts" ADD COLUMN "meta_cornerstone" boolean DEFAULT false;
  ALTER TABLE "_posts_v" ADD COLUMN "version_meta_cornerstone" boolean DEFAULT false;
  ALTER TABLE "pages" ADD COLUMN "meta_cornerstone" boolean DEFAULT false;
  ALTER TABLE "_pages_v" ADD COLUMN "version_meta_cornerstone" boolean DEFAULT false;
  ALTER TABLE "case_studies" ADD COLUMN "meta_cornerstone" boolean DEFAULT false;
  ALTER TABLE "_case_studies_v" ADD COLUMN "version_meta_cornerstone" boolean DEFAULT false;
  ALTER TABLE "checklists" ADD COLUMN "meta_cornerstone" boolean DEFAULT false;
  ALTER TABLE "_checklists_v" ADD COLUMN "version_meta_cornerstone" boolean DEFAULT false;
  ALTER TABLE "data_sheets" ADD COLUMN "meta_cornerstone" boolean DEFAULT false;
  ALTER TABLE "_data_sheets_v" ADD COLUMN "version_meta_cornerstone" boolean DEFAULT false;
  ALTER TABLE "pillar_pages" ADD COLUMN "meta_cornerstone" boolean DEFAULT false;
  ALTER TABLE "_pillar_pages_v" ADD COLUMN "version_meta_cornerstone" boolean DEFAULT false;
  ALTER TABLE "webinars" ADD COLUMN "meta_cornerstone" boolean DEFAULT false;
  ALTER TABLE "_webinars_v" ADD COLUMN "version_meta_cornerstone" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "posts" DROP COLUMN "meta_cornerstone";
  ALTER TABLE "_posts_v" DROP COLUMN "version_meta_cornerstone";
  ALTER TABLE "pages" DROP COLUMN "meta_cornerstone";
  ALTER TABLE "_pages_v" DROP COLUMN "version_meta_cornerstone";
  ALTER TABLE "case_studies" DROP COLUMN "meta_cornerstone";
  ALTER TABLE "_case_studies_v" DROP COLUMN "version_meta_cornerstone";
  ALTER TABLE "checklists" DROP COLUMN "meta_cornerstone";
  ALTER TABLE "_checklists_v" DROP COLUMN "version_meta_cornerstone";
  ALTER TABLE "data_sheets" DROP COLUMN "meta_cornerstone";
  ALTER TABLE "_data_sheets_v" DROP COLUMN "version_meta_cornerstone";
  ALTER TABLE "pillar_pages" DROP COLUMN "meta_cornerstone";
  ALTER TABLE "_pillar_pages_v" DROP COLUMN "version_meta_cornerstone";
  ALTER TABLE "webinars" DROP COLUMN "meta_cornerstone";
  ALTER TABLE "_webinars_v" DROP COLUMN "version_meta_cornerstone";`)
}

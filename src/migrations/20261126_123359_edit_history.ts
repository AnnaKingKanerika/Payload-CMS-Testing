import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "posts" ADD COLUMN "edited_by" varchar;
  ALTER TABLE "posts" ADD COLUMN "edited_by_id" numeric;
  ALTER TABLE "_posts_v" ADD COLUMN "version_edited_by" varchar;
  ALTER TABLE "_posts_v" ADD COLUMN "version_edited_by_id" numeric;
  ALTER TABLE "pages" ADD COLUMN "edited_by" varchar;
  ALTER TABLE "pages" ADD COLUMN "edited_by_id" numeric;
  ALTER TABLE "_pages_v" ADD COLUMN "version_edited_by" varchar;
  ALTER TABLE "_pages_v" ADD COLUMN "version_edited_by_id" numeric;
  ALTER TABLE "case_studies" ADD COLUMN "edited_by" varchar;
  ALTER TABLE "case_studies" ADD COLUMN "edited_by_id" numeric;
  ALTER TABLE "_case_studies_v" ADD COLUMN "version_edited_by" varchar;
  ALTER TABLE "_case_studies_v" ADD COLUMN "version_edited_by_id" numeric;
  ALTER TABLE "checklists" ADD COLUMN "edited_by" varchar;
  ALTER TABLE "checklists" ADD COLUMN "edited_by_id" numeric;
  ALTER TABLE "_checklists_v" ADD COLUMN "version_edited_by" varchar;
  ALTER TABLE "_checklists_v" ADD COLUMN "version_edited_by_id" numeric;
  ALTER TABLE "data_sheets" ADD COLUMN "edited_by" varchar;
  ALTER TABLE "data_sheets" ADD COLUMN "edited_by_id" numeric;
  ALTER TABLE "_data_sheets_v" ADD COLUMN "version_edited_by" varchar;
  ALTER TABLE "_data_sheets_v" ADD COLUMN "version_edited_by_id" numeric;
  ALTER TABLE "pillar_pages" ADD COLUMN "edited_by" varchar;
  ALTER TABLE "pillar_pages" ADD COLUMN "edited_by_id" numeric;
  ALTER TABLE "_pillar_pages_v" ADD COLUMN "version_edited_by" varchar;
  ALTER TABLE "_pillar_pages_v" ADD COLUMN "version_edited_by_id" numeric;
  ALTER TABLE "webinars" ADD COLUMN "edited_by" varchar;
  ALTER TABLE "webinars" ADD COLUMN "edited_by_id" numeric;
  ALTER TABLE "_webinars_v" ADD COLUMN "version_edited_by" varchar;
  ALTER TABLE "_webinars_v" ADD COLUMN "version_edited_by_id" numeric;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "posts" DROP COLUMN "edited_by";
  ALTER TABLE "posts" DROP COLUMN "edited_by_id";
  ALTER TABLE "_posts_v" DROP COLUMN "version_edited_by";
  ALTER TABLE "_posts_v" DROP COLUMN "version_edited_by_id";
  ALTER TABLE "pages" DROP COLUMN "edited_by";
  ALTER TABLE "pages" DROP COLUMN "edited_by_id";
  ALTER TABLE "_pages_v" DROP COLUMN "version_edited_by";
  ALTER TABLE "_pages_v" DROP COLUMN "version_edited_by_id";
  ALTER TABLE "case_studies" DROP COLUMN "edited_by";
  ALTER TABLE "case_studies" DROP COLUMN "edited_by_id";
  ALTER TABLE "_case_studies_v" DROP COLUMN "version_edited_by";
  ALTER TABLE "_case_studies_v" DROP COLUMN "version_edited_by_id";
  ALTER TABLE "checklists" DROP COLUMN "edited_by";
  ALTER TABLE "checklists" DROP COLUMN "edited_by_id";
  ALTER TABLE "_checklists_v" DROP COLUMN "version_edited_by";
  ALTER TABLE "_checklists_v" DROP COLUMN "version_edited_by_id";
  ALTER TABLE "data_sheets" DROP COLUMN "edited_by";
  ALTER TABLE "data_sheets" DROP COLUMN "edited_by_id";
  ALTER TABLE "_data_sheets_v" DROP COLUMN "version_edited_by";
  ALTER TABLE "_data_sheets_v" DROP COLUMN "version_edited_by_id";
  ALTER TABLE "pillar_pages" DROP COLUMN "edited_by";
  ALTER TABLE "pillar_pages" DROP COLUMN "edited_by_id";
  ALTER TABLE "_pillar_pages_v" DROP COLUMN "version_edited_by";
  ALTER TABLE "_pillar_pages_v" DROP COLUMN "version_edited_by_id";
  ALTER TABLE "webinars" DROP COLUMN "edited_by";
  ALTER TABLE "webinars" DROP COLUMN "edited_by_id";
  ALTER TABLE "_webinars_v" DROP COLUMN "version_edited_by";
  ALTER TABLE "_webinars_v" DROP COLUMN "version_edited_by_id";`)
}

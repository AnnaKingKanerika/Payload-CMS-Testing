import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "posts" ADD COLUMN "meta_custom_schema" varchar;
  ALTER TABLE "_posts_v" ADD COLUMN "version_meta_custom_schema" varchar;
  ALTER TABLE "pages" ADD COLUMN "meta_custom_schema" varchar;
  ALTER TABLE "_pages_v" ADD COLUMN "version_meta_custom_schema" varchar;
  ALTER TABLE "case_studies" ADD COLUMN "meta_custom_schema" varchar;
  ALTER TABLE "_case_studies_v" ADD COLUMN "version_meta_custom_schema" varchar;
  ALTER TABLE "checklists" ADD COLUMN "meta_custom_schema" varchar;
  ALTER TABLE "_checklists_v" ADD COLUMN "version_meta_custom_schema" varchar;
  ALTER TABLE "data_sheets" ADD COLUMN "meta_custom_schema" varchar;
  ALTER TABLE "_data_sheets_v" ADD COLUMN "version_meta_custom_schema" varchar;
  ALTER TABLE "pillar_pages" ADD COLUMN "meta_custom_schema" varchar;
  ALTER TABLE "_pillar_pages_v" ADD COLUMN "version_meta_custom_schema" varchar;
  ALTER TABLE "webinars" ADD COLUMN "meta_custom_schema" varchar;
  ALTER TABLE "_webinars_v" ADD COLUMN "version_meta_custom_schema" varchar;
  ALTER TABLE "seo_settings" ADD COLUMN "linkedin" varchar DEFAULT 'https://www.linkedin.com/company/kanerika/';
  ALTER TABLE "seo_settings" ADD COLUMN "instagram" varchar DEFAULT 'https://www.instagram.com/kanerika_inc/';
  ALTER TABLE "seo_settings" ADD COLUMN "youtube" varchar DEFAULT 'https://www.youtube.com/@kanerikainc/';
  ALTER TABLE "seo_settings" ADD COLUMN "facebook" varchar DEFAULT 'https://www.facebook.com/people/Kanerika/100065296068420/';
  ALTER TABLE "seo_settings" ADD COLUMN "other_profiles" varchar;
  ALTER TABLE "seo_settings" ADD COLUMN "auto_schema" boolean DEFAULT true;
  ALTER TABLE "seo_settings" ADD COLUMN "site_schema" varchar;
  ALTER TABLE "seo_settings" ADD COLUMN "google_verification" varchar;
  ALTER TABLE "seo_settings" ADD COLUMN "bing_verification" varchar;
  ALTER TABLE "seo_settings" ADD COLUMN "pinterest_verification" varchar DEFAULT 'c11680bb67b8a3474493156f0499e730';
  ALTER TABLE "seo_settings" ADD COLUMN "yandex_verification" varchar;
  ALTER TABLE "seo_settings" ADD COLUMN "baidu_verification" varchar;
  ALTER TABLE "seo_settings" ADD COLUMN "facebook_verification" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "posts" DROP COLUMN "meta_custom_schema";
  ALTER TABLE "_posts_v" DROP COLUMN "version_meta_custom_schema";
  ALTER TABLE "pages" DROP COLUMN "meta_custom_schema";
  ALTER TABLE "_pages_v" DROP COLUMN "version_meta_custom_schema";
  ALTER TABLE "case_studies" DROP COLUMN "meta_custom_schema";
  ALTER TABLE "_case_studies_v" DROP COLUMN "version_meta_custom_schema";
  ALTER TABLE "checklists" DROP COLUMN "meta_custom_schema";
  ALTER TABLE "_checklists_v" DROP COLUMN "version_meta_custom_schema";
  ALTER TABLE "data_sheets" DROP COLUMN "meta_custom_schema";
  ALTER TABLE "_data_sheets_v" DROP COLUMN "version_meta_custom_schema";
  ALTER TABLE "pillar_pages" DROP COLUMN "meta_custom_schema";
  ALTER TABLE "_pillar_pages_v" DROP COLUMN "version_meta_custom_schema";
  ALTER TABLE "webinars" DROP COLUMN "meta_custom_schema";
  ALTER TABLE "_webinars_v" DROP COLUMN "version_meta_custom_schema";
  ALTER TABLE "seo_settings" DROP COLUMN "linkedin";
  ALTER TABLE "seo_settings" DROP COLUMN "instagram";
  ALTER TABLE "seo_settings" DROP COLUMN "youtube";
  ALTER TABLE "seo_settings" DROP COLUMN "facebook";
  ALTER TABLE "seo_settings" DROP COLUMN "other_profiles";
  ALTER TABLE "seo_settings" DROP COLUMN "auto_schema";
  ALTER TABLE "seo_settings" DROP COLUMN "site_schema";
  ALTER TABLE "seo_settings" DROP COLUMN "google_verification";
  ALTER TABLE "seo_settings" DROP COLUMN "bing_verification";
  ALTER TABLE "seo_settings" DROP COLUMN "pinterest_verification";
  ALTER TABLE "seo_settings" DROP COLUMN "yandex_verification";
  ALTER TABLE "seo_settings" DROP COLUMN "baidu_verification";
  ALTER TABLE "seo_settings" DROP COLUMN "facebook_verification";`)
}

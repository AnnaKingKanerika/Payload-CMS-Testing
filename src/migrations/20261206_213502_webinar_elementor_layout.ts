import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "webinars" ADD COLUMN "elementor_wp_id" numeric;
  ALTER TABLE "webinars" ADD COLUMN "elementor_body_classes" varchar;
  ALTER TABLE "webinars" ADD COLUMN "elementor_css" varchar;
  ALTER TABLE "_webinars_v" ADD COLUMN "version_elementor_wp_id" numeric;
  ALTER TABLE "_webinars_v" ADD COLUMN "version_elementor_body_classes" varchar;
  ALTER TABLE "_webinars_v" ADD COLUMN "version_elementor_css" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "webinars" DROP COLUMN "elementor_wp_id";
  ALTER TABLE "webinars" DROP COLUMN "elementor_body_classes";
  ALTER TABLE "webinars" DROP COLUMN "elementor_css";
  ALTER TABLE "_webinars_v" DROP COLUMN "version_elementor_wp_id";
  ALTER TABLE "_webinars_v" DROP COLUMN "version_elementor_body_classes";
  ALTER TABLE "_webinars_v" DROP COLUMN "version_elementor_css";`)
}

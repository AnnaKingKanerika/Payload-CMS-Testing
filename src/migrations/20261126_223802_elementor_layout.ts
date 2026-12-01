import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages" ADD COLUMN "elementor_wp_id" numeric;
  ALTER TABLE "pages" ADD COLUMN "elementor_body_classes" varchar;
  ALTER TABLE "pages" ADD COLUMN "elementor_css" varchar;
  ALTER TABLE "_pages_v" ADD COLUMN "version_elementor_wp_id" numeric;
  ALTER TABLE "_pages_v" ADD COLUMN "version_elementor_body_classes" varchar;
  ALTER TABLE "_pages_v" ADD COLUMN "version_elementor_css" varchar;
  ALTER TABLE "reuse_templates" ADD COLUMN "block_elementor_wp_id" numeric;
  ALTER TABLE "reuse_templates" ADD COLUMN "block_elementor_body_classes" varchar;
  ALTER TABLE "reuse_templates" ADD COLUMN "block_elementor_css" varchar;
  ALTER TABLE "_reuse_templates_v" ADD COLUMN "version_block_elementor_wp_id" numeric;
  ALTER TABLE "_reuse_templates_v" ADD COLUMN "version_block_elementor_body_classes" varchar;
  ALTER TABLE "_reuse_templates_v" ADD COLUMN "version_block_elementor_css" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages" DROP COLUMN "elementor_wp_id";
  ALTER TABLE "pages" DROP COLUMN "elementor_body_classes";
  ALTER TABLE "pages" DROP COLUMN "elementor_css";
  ALTER TABLE "_pages_v" DROP COLUMN "version_elementor_wp_id";
  ALTER TABLE "_pages_v" DROP COLUMN "version_elementor_body_classes";
  ALTER TABLE "_pages_v" DROP COLUMN "version_elementor_css";
  ALTER TABLE "reuse_templates" DROP COLUMN "block_elementor_wp_id";
  ALTER TABLE "reuse_templates" DROP COLUMN "block_elementor_body_classes";
  ALTER TABLE "reuse_templates" DROP COLUMN "block_elementor_css";
  ALTER TABLE "_reuse_templates_v" DROP COLUMN "version_block_elementor_wp_id";
  ALTER TABLE "_reuse_templates_v" DROP COLUMN "version_block_elementor_body_classes";
  ALTER TABLE "_reuse_templates_v" DROP COLUMN "version_block_elementor_css";`)
}

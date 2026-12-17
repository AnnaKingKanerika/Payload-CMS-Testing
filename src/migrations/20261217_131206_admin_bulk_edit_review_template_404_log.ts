import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_posts_review_status" AS ENUM('none', 'pending');
  CREATE TYPE "public"."enum__posts_v_version_review_status" AS ENUM('none', 'pending');
  CREATE TYPE "public"."enum_pages_template" AS ENUM('default', 'elementor_header_footer', 'elementor_canvas');
  CREATE TYPE "public"."enum__pages_v_version_template" AS ENUM('default', 'elementor_header_footer', 'elementor_canvas');
  CREATE TYPE "public"."enum_checklists_review_status" AS ENUM('none', 'pending');
  CREATE TYPE "public"."enum__checklists_v_version_review_status" AS ENUM('none', 'pending');
  CREATE TABLE "not_found_log" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"path" varchar NOT NULL,
  	"hits" numeric DEFAULT 1,
  	"referrer" varchar,
  	"first_seen" timestamp(3) with time zone,
  	"last_seen" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  -- template was free text nothing used (all empty on live, 17 Dec): anything else is cleared before the type change.
  UPDATE "pages" SET "template" = NULL WHERE "template" IS NOT NULL AND "template" NOT IN ('default', 'elementor_header_footer', 'elementor_canvas');
  UPDATE "_pages_v" SET "version_template" = NULL WHERE "version_template" IS NOT NULL AND "version_template" NOT IN ('default', 'elementor_header_footer', 'elementor_canvas');
  ALTER TABLE "pages" ALTER COLUMN "template" SET DEFAULT 'default'::"public"."enum_pages_template";
  ALTER TABLE "pages" ALTER COLUMN "template" SET DATA TYPE "public"."enum_pages_template" USING "template"::"public"."enum_pages_template";
  ALTER TABLE "_pages_v" ALTER COLUMN "version_template" SET DEFAULT 'default'::"public"."enum__pages_v_version_template";
  ALTER TABLE "_pages_v" ALTER COLUMN "version_template" SET DATA TYPE "public"."enum__pages_v_version_template" USING "version_template"::"public"."enum__pages_v_version_template";
  ALTER TABLE "posts" ADD COLUMN "primary_category_id" integer;
  ALTER TABLE "posts" ADD COLUMN "review_status" "enum_posts_review_status" DEFAULT 'none';
  ALTER TABLE "_posts_v" ADD COLUMN "version_primary_category_id" integer;
  ALTER TABLE "_posts_v" ADD COLUMN "version_review_status" "enum__posts_v_version_review_status" DEFAULT 'none';
  ALTER TABLE "checklists" ADD COLUMN "review_status" "enum_checklists_review_status" DEFAULT 'none';
  ALTER TABLE "_checklists_v" ADD COLUMN "version_review_status" "enum__checklists_v_version_review_status" DEFAULT 'none';
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "not_found_log_id" integer;
  CREATE UNIQUE INDEX "not_found_log_path_idx" ON "not_found_log" USING btree ("path");
  CREATE INDEX "not_found_log_hits_idx" ON "not_found_log" USING btree ("hits");
  CREATE INDEX "not_found_log_last_seen_idx" ON "not_found_log" USING btree ("last_seen");
  CREATE INDEX "not_found_log_updated_at_idx" ON "not_found_log" USING btree ("updated_at");
  CREATE INDEX "not_found_log_created_at_idx" ON "not_found_log" USING btree ("created_at");
  ALTER TABLE "posts" ADD CONSTRAINT "posts_primary_category_id_categories_id_fk" FOREIGN KEY ("primary_category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_version_primary_category_id_categories_id_fk" FOREIGN KEY ("version_primary_category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_not_found_log_fk" FOREIGN KEY ("not_found_log_id") REFERENCES "public"."not_found_log"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "posts_primary_category_idx" ON "posts" USING btree ("primary_category_id");
  CREATE INDEX "posts_review_status_idx" ON "posts" USING btree ("review_status");
  CREATE INDEX "_posts_v_version_version_primary_category_idx" ON "_posts_v" USING btree ("version_primary_category_id");
  CREATE INDEX "_posts_v_version_version_review_status_idx" ON "_posts_v" USING btree ("version_review_status");
  CREATE INDEX "checklists_review_status_idx" ON "checklists" USING btree ("review_status");
  CREATE INDEX "_checklists_v_version_version_review_status_idx" ON "_checklists_v" USING btree ("version_review_status");
  CREATE INDEX "payload_locked_documents_rels_not_found_log_id_idx" ON "payload_locked_documents_rels" USING btree ("not_found_log_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "not_found_log" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "not_found_log" CASCADE;
  ALTER TABLE "posts" DROP CONSTRAINT "posts_primary_category_id_categories_id_fk";
  
  ALTER TABLE "_posts_v" DROP CONSTRAINT "_posts_v_version_primary_category_id_categories_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_not_found_log_fk";
  
  DROP INDEX "posts_primary_category_idx";
  DROP INDEX "posts_review_status_idx";
  DROP INDEX "_posts_v_version_version_primary_category_idx";
  DROP INDEX "_posts_v_version_version_review_status_idx";
  DROP INDEX "checklists_review_status_idx";
  DROP INDEX "_checklists_v_version_version_review_status_idx";
  DROP INDEX "payload_locked_documents_rels_not_found_log_id_idx";
  ALTER TABLE "pages" ALTER COLUMN "template" SET DATA TYPE varchar;
  ALTER TABLE "pages" ALTER COLUMN "template" DROP DEFAULT;
  ALTER TABLE "_pages_v" ALTER COLUMN "version_template" SET DATA TYPE varchar;
  ALTER TABLE "_pages_v" ALTER COLUMN "version_template" DROP DEFAULT;
  ALTER TABLE "posts" DROP COLUMN "primary_category_id";
  ALTER TABLE "posts" DROP COLUMN "review_status";
  ALTER TABLE "_posts_v" DROP COLUMN "version_primary_category_id";
  ALTER TABLE "_posts_v" DROP COLUMN "version_review_status";
  ALTER TABLE "checklists" DROP COLUMN "review_status";
  ALTER TABLE "_checklists_v" DROP COLUMN "version_review_status";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "not_found_log_id";
  DROP TYPE "public"."enum_posts_review_status";
  DROP TYPE "public"."enum__posts_v_version_review_status";
  DROP TYPE "public"."enum_pages_template";
  DROP TYPE "public"."enum__pages_v_version_template";
  DROP TYPE "public"."enum_checklists_review_status";
  DROP TYPE "public"."enum__checklists_v_version_review_status";`)
}

import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_rc_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__rc_v_blocks_hero_slider_slides_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__rc_v_blocks_hero_slider_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rc_v_blocks_logo_strip_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rc_v_blocks_contact_section_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rc_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_form_entries_status" AS ENUM('new', 'read', 'spam');
  CREATE TYPE "public"."enum_payload_folders_folder_type" AS ENUM('media');
  CREATE TYPE "public"."enum__seo_settings_v_version_schema_rules_content_types" AS ENUM('pages', 'posts', 'case-studies', 'webinars', 'checklists', 'data-sheets', 'pillar-pages', 'archive', 'author', 'home');
  CREATE TYPE "public"."enum__seo_settings_v_version_separator" AS ENUM('|', '-', '–', '—', '·', '•', '»', '/');
  ALTER TYPE "public"."enum_redirects_type" ADD VALUE '307';
  ALTER TYPE "public"."enum_redirects_type" ADD VALUE '308';
  ALTER TYPE "public"."enum_redirects_type" ADD VALUE '410';
  CREATE TABLE "_rc_v_blocks_hero_slider_slides" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"logo_id" integer,
  	"title" varchar,
  	"text" varchar,
  	"narrow" boolean DEFAULT false,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum__rc_v_blocks_hero_slider_slides_button_style" DEFAULT 'gradient',
  	"button_new_tab" boolean,
  	"video_id" integer,
  	"poster_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rc_v_blocks_hero_slider_stats" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"value" varchar,
  	"label" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rc_v_blocks_hero_slider_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rc_v_blocks_hero_slider_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rc_v_blocks_hero_slider" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"autoplay" numeric DEFAULT 8,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_rc_v_blocks_logo_strip_logos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"height" numeric DEFAULT 67,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rc_v_blocks_logo_strip_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rc_v_blocks_logo_strip_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rc_v_blocks_logo_strip" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"per_view_desktop" numeric DEFAULT 8,
  	"per_view_tablet" numeric DEFAULT 2,
  	"per_view_mobile" numeric DEFAULT 3,
  	"speed" numeric DEFAULT 2,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_rc_v_blocks_contact_section_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rc_v_blocks_contact_section_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rc_v_blocks_contact_section" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar DEFAULT 'Let’s Transform Your Business',
  	"image_id" integer,
  	"consent" varchar,
  	"button_label" varchar DEFAULT 'Submit',
  	"form_name" varchar DEFAULT 'Home page',
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_rc_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_generate_slug" boolean DEFAULT true,
  	"version_slug" varchar,
  	"version_used_on" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__rc_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "payload_folders_folder_type" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_payload_folders_folder_type",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "payload_folders" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"folder_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_seo_settings_v_version_schema_rules_content_types" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__seo_settings_v_version_schema_rules_content_types",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_seo_settings_v_version_schema_rules" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"active" boolean DEFAULT true,
  	"include_paths" varchar,
  	"exclude_paths" varchar,
  	"code" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_seo_settings_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_site_name" varchar DEFAULT 'Kanerika',
  	"version_separator" "enum__seo_settings_v_version_separator" DEFAULT '|',
  	"version_default_description" varchar,
  	"version_default_image_id" integer,
  	"version_twitter_handle" varchar DEFAULT '@kanerikaSoft',
  	"version_linkedin" varchar DEFAULT 'https://www.linkedin.com/company/kanerika/',
  	"version_instagram" varchar DEFAULT 'https://www.instagram.com/kanerika_inc/',
  	"version_youtube" varchar DEFAULT 'https://www.youtube.com/@kanerikainc/',
  	"version_facebook" varchar DEFAULT 'https://www.facebook.com/people/Kanerika/100065296068420/',
  	"version_other_profiles" varchar,
  	"version_auto_schema" boolean DEFAULT true,
  	"version_site_schema" varchar,
  	"version_robots_txt" varchar,
  	"version_llms_txt" varchar,
  	"version_google_verification" varchar,
  	"version_bing_verification" varchar,
  	"version_pinterest_verification" varchar DEFAULT 'c11680bb67b8a3474493156f0499e730',
  	"version_yandex_verification" varchar,
  	"version_baidu_verification" varchar,
  	"version_facebook_verification" varchar,
  	"version_noindex_site" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "rc_blocks_hero_slider_slides" ALTER COLUMN "title" DROP NOT NULL;
  ALTER TABLE "rc_blocks_hero_slider_stats" ALTER COLUMN "value" DROP NOT NULL;
  ALTER TABLE "rc_blocks_hero_slider_stats" ALTER COLUMN "label" DROP NOT NULL;
  ALTER TABLE "rc_blocks_logo_strip_logos" ALTER COLUMN "image_id" DROP NOT NULL;
  ALTER TABLE "rc" ALTER COLUMN "title" DROP NOT NULL;
  ALTER TABLE "rc" ALTER COLUMN "slug" DROP NOT NULL;
  ALTER TABLE "reuse_templates" ADD COLUMN "deleted_at" timestamp(3) with time zone;
  ALTER TABLE "_reuse_templates_v" ADD COLUMN "version_deleted_at" timestamp(3) with time zone;
  ALTER TABLE "rc" ADD COLUMN "deleted_at" timestamp(3) with time zone;
  ALTER TABLE "rc" ADD COLUMN "_status" "enum_rc_status" DEFAULT 'draft';
  ALTER TABLE "custom_code" ADD COLUMN "deleted_at" timestamp(3) with time zone;
  ALTER TABLE "_custom_code_v" ADD COLUMN "version_deleted_at" timestamp(3) with time zone;
  ALTER TABLE "media" ADD COLUMN "folder_id" integer;
  ALTER TABLE "media" ADD COLUMN "sizes_og_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_og_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_og_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_og_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_og_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_og_filename" varchar;
  ALTER TABLE "redirects" ADD COLUMN "enabled" boolean DEFAULT true;
  ALTER TABLE "form_entries" ADD COLUMN "status" "enum_form_entries_status" DEFAULT 'new';
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "payload_folders_id" integer;
  ALTER TABLE "_rc_v_blocks_hero_slider_slides" ADD CONSTRAINT "_rc_v_blocks_hero_slider_slides_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rc_v_blocks_hero_slider_slides" ADD CONSTRAINT "_rc_v_blocks_hero_slider_slides_video_id_media_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rc_v_blocks_hero_slider_slides" ADD CONSTRAINT "_rc_v_blocks_hero_slider_slides_poster_id_media_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rc_v_blocks_hero_slider_slides" ADD CONSTRAINT "_rc_v_blocks_hero_slider_slides_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rc_v_blocks_hero_slider"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rc_v_blocks_hero_slider_stats" ADD CONSTRAINT "_rc_v_blocks_hero_slider_stats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rc_v_blocks_hero_slider"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rc_v_blocks_hero_slider_hide_on" ADD CONSTRAINT "_rc_v_blocks_hero_slider_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rc_v_blocks_hero_slider"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rc_v_blocks_hero_slider" ADD CONSTRAINT "_rc_v_blocks_hero_slider_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rc_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rc_v_blocks_logo_strip_logos" ADD CONSTRAINT "_rc_v_blocks_logo_strip_logos_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rc_v_blocks_logo_strip_logos" ADD CONSTRAINT "_rc_v_blocks_logo_strip_logos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rc_v_blocks_logo_strip"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rc_v_blocks_logo_strip_hide_on" ADD CONSTRAINT "_rc_v_blocks_logo_strip_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rc_v_blocks_logo_strip"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rc_v_blocks_logo_strip" ADD CONSTRAINT "_rc_v_blocks_logo_strip_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rc_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rc_v_blocks_contact_section_hide_on" ADD CONSTRAINT "_rc_v_blocks_contact_section_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rc_v_blocks_contact_section"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rc_v_blocks_contact_section" ADD CONSTRAINT "_rc_v_blocks_contact_section_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rc_v_blocks_contact_section" ADD CONSTRAINT "_rc_v_blocks_contact_section_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rc_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rc_v" ADD CONSTRAINT "_rc_v_parent_id_rc_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rc"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_folders_folder_type" ADD CONSTRAINT "payload_folders_folder_type_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_folders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_folders" ADD CONSTRAINT "payload_folders_folder_id_payload_folders_id_fk" FOREIGN KEY ("folder_id") REFERENCES "public"."payload_folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_seo_settings_v_version_schema_rules_content_types" ADD CONSTRAINT "_seo_settings_v_version_schema_rules_content_types_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_seo_settings_v_version_schema_rules"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_seo_settings_v_version_schema_rules" ADD CONSTRAINT "_seo_settings_v_version_schema_rules_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_seo_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_seo_settings_v" ADD CONSTRAINT "_seo_settings_v_version_default_image_id_media_id_fk" FOREIGN KEY ("version_default_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "_rc_v_blocks_hero_slider_slides_order_idx" ON "_rc_v_blocks_hero_slider_slides" USING btree ("_order");
  CREATE INDEX "_rc_v_blocks_hero_slider_slides_parent_id_idx" ON "_rc_v_blocks_hero_slider_slides" USING btree ("_parent_id");
  CREATE INDEX "_rc_v_blocks_hero_slider_slides_logo_idx" ON "_rc_v_blocks_hero_slider_slides" USING btree ("logo_id");
  CREATE INDEX "_rc_v_blocks_hero_slider_slides_video_idx" ON "_rc_v_blocks_hero_slider_slides" USING btree ("video_id");
  CREATE INDEX "_rc_v_blocks_hero_slider_slides_poster_idx" ON "_rc_v_blocks_hero_slider_slides" USING btree ("poster_id");
  CREATE INDEX "_rc_v_blocks_hero_slider_stats_order_idx" ON "_rc_v_blocks_hero_slider_stats" USING btree ("_order");
  CREATE INDEX "_rc_v_blocks_hero_slider_stats_parent_id_idx" ON "_rc_v_blocks_hero_slider_stats" USING btree ("_parent_id");
  CREATE INDEX "_rc_v_blocks_hero_slider_hide_on_order_idx" ON "_rc_v_blocks_hero_slider_hide_on" USING btree ("order");
  CREATE INDEX "_rc_v_blocks_hero_slider_hide_on_parent_idx" ON "_rc_v_blocks_hero_slider_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rc_v_blocks_hero_slider_order_idx" ON "_rc_v_blocks_hero_slider" USING btree ("_order");
  CREATE INDEX "_rc_v_blocks_hero_slider_parent_id_idx" ON "_rc_v_blocks_hero_slider" USING btree ("_parent_id");
  CREATE INDEX "_rc_v_blocks_hero_slider_path_idx" ON "_rc_v_blocks_hero_slider" USING btree ("_path");
  CREATE INDEX "_rc_v_blocks_logo_strip_logos_order_idx" ON "_rc_v_blocks_logo_strip_logos" USING btree ("_order");
  CREATE INDEX "_rc_v_blocks_logo_strip_logos_parent_id_idx" ON "_rc_v_blocks_logo_strip_logos" USING btree ("_parent_id");
  CREATE INDEX "_rc_v_blocks_logo_strip_logos_image_idx" ON "_rc_v_blocks_logo_strip_logos" USING btree ("image_id");
  CREATE INDEX "_rc_v_blocks_logo_strip_hide_on_order_idx" ON "_rc_v_blocks_logo_strip_hide_on" USING btree ("order");
  CREATE INDEX "_rc_v_blocks_logo_strip_hide_on_parent_idx" ON "_rc_v_blocks_logo_strip_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rc_v_blocks_logo_strip_order_idx" ON "_rc_v_blocks_logo_strip" USING btree ("_order");
  CREATE INDEX "_rc_v_blocks_logo_strip_parent_id_idx" ON "_rc_v_blocks_logo_strip" USING btree ("_parent_id");
  CREATE INDEX "_rc_v_blocks_logo_strip_path_idx" ON "_rc_v_blocks_logo_strip" USING btree ("_path");
  CREATE INDEX "_rc_v_blocks_contact_section_hide_on_order_idx" ON "_rc_v_blocks_contact_section_hide_on" USING btree ("order");
  CREATE INDEX "_rc_v_blocks_contact_section_hide_on_parent_idx" ON "_rc_v_blocks_contact_section_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rc_v_blocks_contact_section_order_idx" ON "_rc_v_blocks_contact_section" USING btree ("_order");
  CREATE INDEX "_rc_v_blocks_contact_section_parent_id_idx" ON "_rc_v_blocks_contact_section" USING btree ("_parent_id");
  CREATE INDEX "_rc_v_blocks_contact_section_path_idx" ON "_rc_v_blocks_contact_section" USING btree ("_path");
  CREATE INDEX "_rc_v_blocks_contact_section_image_idx" ON "_rc_v_blocks_contact_section" USING btree ("image_id");
  CREATE INDEX "_rc_v_parent_idx" ON "_rc_v" USING btree ("parent_id");
  CREATE INDEX "_rc_v_version_version_slug_idx" ON "_rc_v" USING btree ("version_slug");
  CREATE INDEX "_rc_v_version_version_updated_at_idx" ON "_rc_v" USING btree ("version_updated_at");
  CREATE INDEX "_rc_v_version_version_created_at_idx" ON "_rc_v" USING btree ("version_created_at");
  CREATE INDEX "_rc_v_version_version_deleted_at_idx" ON "_rc_v" USING btree ("version_deleted_at");
  CREATE INDEX "_rc_v_version_version__status_idx" ON "_rc_v" USING btree ("version__status");
  CREATE INDEX "_rc_v_created_at_idx" ON "_rc_v" USING btree ("created_at");
  CREATE INDEX "_rc_v_updated_at_idx" ON "_rc_v" USING btree ("updated_at");
  CREATE INDEX "_rc_v_latest_idx" ON "_rc_v" USING btree ("latest");
  CREATE INDEX "payload_folders_folder_type_order_idx" ON "payload_folders_folder_type" USING btree ("order");
  CREATE INDEX "payload_folders_folder_type_parent_idx" ON "payload_folders_folder_type" USING btree ("parent_id");
  CREATE INDEX "payload_folders_name_idx" ON "payload_folders" USING btree ("name");
  CREATE INDEX "payload_folders_folder_idx" ON "payload_folders" USING btree ("folder_id");
  CREATE INDEX "payload_folders_updated_at_idx" ON "payload_folders" USING btree ("updated_at");
  CREATE INDEX "payload_folders_created_at_idx" ON "payload_folders" USING btree ("created_at");
  CREATE INDEX "_seo_settings_v_version_schema_rules_content_types_order_idx" ON "_seo_settings_v_version_schema_rules_content_types" USING btree ("order");
  CREATE INDEX "_seo_settings_v_version_schema_rules_content_types_parent_idx" ON "_seo_settings_v_version_schema_rules_content_types" USING btree ("parent_id");
  CREATE INDEX "_seo_settings_v_version_schema_rules_order_idx" ON "_seo_settings_v_version_schema_rules" USING btree ("_order");
  CREATE INDEX "_seo_settings_v_version_schema_rules_parent_id_idx" ON "_seo_settings_v_version_schema_rules" USING btree ("_parent_id");
  CREATE INDEX "_seo_settings_v_version_version_default_image_idx" ON "_seo_settings_v" USING btree ("version_default_image_id");
  CREATE INDEX "_seo_settings_v_created_at_idx" ON "_seo_settings_v" USING btree ("created_at");
  CREATE INDEX "_seo_settings_v_updated_at_idx" ON "_seo_settings_v" USING btree ("updated_at");
  ALTER TABLE "media" ADD CONSTRAINT "media_folder_id_payload_folders_id_fk" FOREIGN KEY ("folder_id") REFERENCES "public"."payload_folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payload_folders_fk" FOREIGN KEY ("payload_folders_id") REFERENCES "public"."payload_folders"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "reuse_templates_deleted_at_idx" ON "reuse_templates" USING btree ("deleted_at");
  CREATE INDEX "_reuse_templates_v_version_version_deleted_at_idx" ON "_reuse_templates_v" USING btree ("version_deleted_at");
  CREATE INDEX "rc_deleted_at_idx" ON "rc" USING btree ("deleted_at");
  CREATE INDEX "rc__status_idx" ON "rc" USING btree ("_status");
  CREATE INDEX "custom_code_deleted_at_idx" ON "custom_code" USING btree ("deleted_at");
  CREATE INDEX "_custom_code_v_version_version_deleted_at_idx" ON "_custom_code_v" USING btree ("version_deleted_at");
  CREATE INDEX "media_folder_idx" ON "media" USING btree ("folder_id");
  CREATE INDEX "media_sizes_og_sizes_og_filename_idx" ON "media" USING btree ("sizes_og_filename");
  CREATE INDEX "form_entries_status_idx" ON "form_entries" USING btree ("status");
  CREATE INDEX "payload_locked_documents_rels_payload_folders_id_idx" ON "payload_locked_documents_rels" USING btree ("payload_folders_id");`)

  // Data: Reusable Containers that exist today are live on the site, so they start as published
  // (the new _status column defaults to draft). Form submissions received before today count as
  // read, so only new ones show as "New".
  await db.execute(sql`
  UPDATE "rc" SET "_status" = 'published' WHERE "_status" IS NULL OR "_status" = 'draft';
  UPDATE "form_entries" SET "status" = 'read';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "_rc_v_blocks_hero_slider_slides" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rc_v_blocks_hero_slider_stats" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rc_v_blocks_hero_slider_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rc_v_blocks_hero_slider" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rc_v_blocks_logo_strip_logos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rc_v_blocks_logo_strip_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rc_v_blocks_logo_strip" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rc_v_blocks_contact_section_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rc_v_blocks_contact_section" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rc_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload_folders_folder_type" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload_folders" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_seo_settings_v_version_schema_rules_content_types" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_seo_settings_v_version_schema_rules" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_seo_settings_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "_rc_v_blocks_hero_slider_slides" CASCADE;
  DROP TABLE "_rc_v_blocks_hero_slider_stats" CASCADE;
  DROP TABLE "_rc_v_blocks_hero_slider_hide_on" CASCADE;
  DROP TABLE "_rc_v_blocks_hero_slider" CASCADE;
  DROP TABLE "_rc_v_blocks_logo_strip_logos" CASCADE;
  DROP TABLE "_rc_v_blocks_logo_strip_hide_on" CASCADE;
  DROP TABLE "_rc_v_blocks_logo_strip" CASCADE;
  DROP TABLE "_rc_v_blocks_contact_section_hide_on" CASCADE;
  DROP TABLE "_rc_v_blocks_contact_section" CASCADE;
  DROP TABLE "_rc_v" CASCADE;
  DROP TABLE "payload_folders_folder_type" CASCADE;
  DROP TABLE "payload_folders" CASCADE;
  DROP TABLE "_seo_settings_v_version_schema_rules_content_types" CASCADE;
  DROP TABLE "_seo_settings_v_version_schema_rules" CASCADE;
  DROP TABLE "_seo_settings_v" CASCADE;
  ALTER TABLE "media" DROP CONSTRAINT "media_folder_id_payload_folders_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_payload_folders_fk";
  
  ALTER TABLE "redirects" ALTER COLUMN "type" SET DATA TYPE text;
  DROP TYPE "public"."enum_redirects_type";
  CREATE TYPE "public"."enum_redirects_type" AS ENUM('301', '302');
  ALTER TABLE "redirects" ALTER COLUMN "type" SET DATA TYPE "public"."enum_redirects_type" USING "type"::"public"."enum_redirects_type";
  DROP INDEX "reuse_templates_deleted_at_idx";
  DROP INDEX "_reuse_templates_v_version_version_deleted_at_idx";
  DROP INDEX "rc_deleted_at_idx";
  DROP INDEX "rc__status_idx";
  DROP INDEX "custom_code_deleted_at_idx";
  DROP INDEX "_custom_code_v_version_version_deleted_at_idx";
  DROP INDEX "media_folder_idx";
  DROP INDEX "media_sizes_og_sizes_og_filename_idx";
  DROP INDEX "form_entries_status_idx";
  DROP INDEX "payload_locked_documents_rels_payload_folders_id_idx";
  ALTER TABLE "rc_blocks_hero_slider_slides" ALTER COLUMN "title" SET NOT NULL;
  ALTER TABLE "rc_blocks_hero_slider_stats" ALTER COLUMN "value" SET NOT NULL;
  ALTER TABLE "rc_blocks_hero_slider_stats" ALTER COLUMN "label" SET NOT NULL;
  ALTER TABLE "rc_blocks_logo_strip_logos" ALTER COLUMN "image_id" SET NOT NULL;
  ALTER TABLE "rc" ALTER COLUMN "title" SET NOT NULL;
  ALTER TABLE "rc" ALTER COLUMN "slug" SET NOT NULL;
  ALTER TABLE "reuse_templates" DROP COLUMN "deleted_at";
  ALTER TABLE "_reuse_templates_v" DROP COLUMN "version_deleted_at";
  ALTER TABLE "rc" DROP COLUMN "deleted_at";
  ALTER TABLE "rc" DROP COLUMN "_status";
  ALTER TABLE "custom_code" DROP COLUMN "deleted_at";
  ALTER TABLE "_custom_code_v" DROP COLUMN "version_deleted_at";
  ALTER TABLE "media" DROP COLUMN "folder_id";
  ALTER TABLE "media" DROP COLUMN "sizes_og_url";
  ALTER TABLE "media" DROP COLUMN "sizes_og_width";
  ALTER TABLE "media" DROP COLUMN "sizes_og_height";
  ALTER TABLE "media" DROP COLUMN "sizes_og_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_og_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_og_filename";
  ALTER TABLE "redirects" DROP COLUMN "enabled";
  ALTER TABLE "form_entries" DROP COLUMN "status";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "payload_folders_id";
  DROP TYPE "public"."enum_rc_status";
  DROP TYPE "public"."enum__rc_v_blocks_hero_slider_slides_button_style";
  DROP TYPE "public"."enum__rc_v_blocks_hero_slider_hide_on";
  DROP TYPE "public"."enum__rc_v_blocks_logo_strip_hide_on";
  DROP TYPE "public"."enum__rc_v_blocks_contact_section_hide_on";
  DROP TYPE "public"."enum__rc_v_version_status";
  DROP TYPE "public"."enum_form_entries_status";
  DROP TYPE "public"."enum_payload_folders_folder_type";
  DROP TYPE "public"."enum__seo_settings_v_version_schema_rules_content_types";
  DROP TYPE "public"."enum__seo_settings_v_version_separator";`)
}

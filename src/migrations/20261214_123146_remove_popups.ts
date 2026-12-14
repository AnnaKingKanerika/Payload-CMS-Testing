import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "popups_display_include_paths" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "popups_display_include_types" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "popups_display_exclude_paths" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "popups_display_exclude_types" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "popups" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "popups_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "popups_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "popups_display_include_paths" CASCADE;
  DROP TABLE "popups_display_include_types" CASCADE;
  DROP TABLE "popups_display_exclude_paths" CASCADE;
  DROP TABLE "popups_display_exclude_types" CASCADE;
  DROP TABLE "popups" CASCADE;
  DROP TABLE "popups_texts" CASCADE;
  DROP TABLE "popups_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_popups_fk";
  
  DROP INDEX IF EXISTS "payload_locked_documents_rels_popups_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "popups_id";
  DROP TYPE "public"."enum_popups_display_include_types";
  DROP TYPE "public"."enum_popups_display_exclude_types";
  DROP TYPE "public"."enum_popups_display_show_on";
  DROP TYPE "public"."enum_popups_display_frequency";
  DROP TYPE "public"."enum_popups_look_animation";
  DROP TYPE "public"."enum_popups_look_position";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_popups_display_include_types" AS ENUM('pages', 'posts', 'case-studies', 'checklists', 'data-sheets', 'pillar-pages', 'webinars');
  CREATE TYPE "public"."enum_popups_display_exclude_types" AS ENUM('pages', 'posts', 'case-studies', 'checklists', 'data-sheets', 'pillar-pages', 'webinars');
  CREATE TYPE "public"."enum_popups_display_show_on" AS ENUM('everywhere', 'selected');
  CREATE TYPE "public"."enum_popups_display_frequency" AS ENUM('always', 'session', 'days', 'once');
  CREATE TYPE "public"."enum_popups_look_animation" AS ENUM('none', 'fade', 'slideUp', 'zoom');
  CREATE TYPE "public"."enum_popups_look_position" AS ENUM('center', 'bottom');
  CREATE TABLE "popups_display_include_paths" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"path" varchar NOT NULL,
  	"children" boolean DEFAULT false
  );
  
  CREATE TABLE "popups_display_include_types" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_popups_display_include_types",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "popups_display_exclude_paths" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"path" varchar NOT NULL,
  	"children" boolean DEFAULT false
  );
  
  CREATE TABLE "popups_display_exclude_types" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_popups_display_exclude_types",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "popups" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"active" boolean DEFAULT true,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar NOT NULL,
  	"wp_id" numeric,
  	"elementor_wp_id" numeric,
  	"elementor_body_classes" varchar,
  	"elementor_css" varchar,
  	"content" jsonb,
  	"form_id" integer,
  	"triggers_on_delay" boolean,
  	"triggers_delay" numeric DEFAULT 10,
  	"triggers_on_scroll" boolean,
  	"triggers_scroll" numeric DEFAULT 50,
  	"triggers_on_inactivity" boolean,
  	"triggers_inactivity" numeric DEFAULT 15,
  	"triggers_on_exit" boolean,
  	"triggers_open_selector" varchar,
  	"display_show_on" "enum_popups_display_show_on" DEFAULT 'selected',
  	"display_frequency" "enum_popups_display_frequency" DEFAULT 'session',
  	"display_days" numeric DEFAULT 1,
  	"display_hide_after_form" boolean DEFAULT true,
  	"look_width" numeric DEFAULT 640,
  	"look_radius" numeric DEFAULT 16,
  	"look_padding" numeric DEFAULT 0,
  	"look_background" varchar DEFAULT '#ffffff',
  	"look_animation" "enum_popups_look_animation" DEFAULT 'fade',
  	"look_position" "enum_popups_look_position" DEFAULT 'center',
  	"look_close_on_backdrop" boolean DEFAULT true,
  	"look_video" boolean DEFAULT false,
  	"look_css" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "popups_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "popups_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"posts_id" integer,
  	"pages_id" integer,
  	"case_studies_id" integer,
  	"checklists_id" integer,
  	"data_sheets_id" integer,
  	"pillar_pages_id" integer,
  	"webinars_id" integer,
  	"categories_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "popups_id" integer;
  ALTER TABLE "popups_display_include_paths" ADD CONSTRAINT "popups_display_include_paths_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."popups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "popups_display_include_types" ADD CONSTRAINT "popups_display_include_types_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."popups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "popups_display_exclude_paths" ADD CONSTRAINT "popups_display_exclude_paths_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."popups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "popups_display_exclude_types" ADD CONSTRAINT "popups_display_exclude_types_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."popups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "popups" ADD CONSTRAINT "popups_form_id_forms_id_fk" FOREIGN KEY ("form_id") REFERENCES "public"."forms"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "popups_texts" ADD CONSTRAINT "popups_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."popups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "popups_rels" ADD CONSTRAINT "popups_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."popups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "popups_rels" ADD CONSTRAINT "popups_rels_posts_fk" FOREIGN KEY ("posts_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "popups_rels" ADD CONSTRAINT "popups_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "popups_rels" ADD CONSTRAINT "popups_rels_case_studies_fk" FOREIGN KEY ("case_studies_id") REFERENCES "public"."case_studies"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "popups_rels" ADD CONSTRAINT "popups_rels_checklists_fk" FOREIGN KEY ("checklists_id") REFERENCES "public"."checklists"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "popups_rels" ADD CONSTRAINT "popups_rels_data_sheets_fk" FOREIGN KEY ("data_sheets_id") REFERENCES "public"."data_sheets"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "popups_rels" ADD CONSTRAINT "popups_rels_pillar_pages_fk" FOREIGN KEY ("pillar_pages_id") REFERENCES "public"."pillar_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "popups_rels" ADD CONSTRAINT "popups_rels_webinars_fk" FOREIGN KEY ("webinars_id") REFERENCES "public"."webinars"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "popups_rels" ADD CONSTRAINT "popups_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "popups_display_include_paths_order_idx" ON "popups_display_include_paths" USING btree ("_order");
  CREATE INDEX "popups_display_include_paths_parent_id_idx" ON "popups_display_include_paths" USING btree ("_parent_id");
  CREATE INDEX "popups_display_include_types_order_idx" ON "popups_display_include_types" USING btree ("order");
  CREATE INDEX "popups_display_include_types_parent_idx" ON "popups_display_include_types" USING btree ("parent_id");
  CREATE INDEX "popups_display_exclude_paths_order_idx" ON "popups_display_exclude_paths" USING btree ("_order");
  CREATE INDEX "popups_display_exclude_paths_parent_id_idx" ON "popups_display_exclude_paths" USING btree ("_parent_id");
  CREATE INDEX "popups_display_exclude_types_order_idx" ON "popups_display_exclude_types" USING btree ("order");
  CREATE INDEX "popups_display_exclude_types_parent_idx" ON "popups_display_exclude_types" USING btree ("parent_id");
  CREATE UNIQUE INDEX "popups_slug_idx" ON "popups" USING btree ("slug");
  CREATE INDEX "popups_wp_id_idx" ON "popups" USING btree ("wp_id");
  CREATE INDEX "popups_form_idx" ON "popups" USING btree ("form_id");
  CREATE INDEX "popups_updated_at_idx" ON "popups" USING btree ("updated_at");
  CREATE INDEX "popups_created_at_idx" ON "popups" USING btree ("created_at");
  CREATE INDEX "popups_texts_order_parent" ON "popups_texts" USING btree ("order","parent_id");
  CREATE INDEX "popups_rels_order_idx" ON "popups_rels" USING btree ("order");
  CREATE INDEX "popups_rels_parent_idx" ON "popups_rels" USING btree ("parent_id");
  CREATE INDEX "popups_rels_path_idx" ON "popups_rels" USING btree ("path");
  CREATE INDEX "popups_rels_posts_id_idx" ON "popups_rels" USING btree ("posts_id");
  CREATE INDEX "popups_rels_pages_id_idx" ON "popups_rels" USING btree ("pages_id");
  CREATE INDEX "popups_rels_case_studies_id_idx" ON "popups_rels" USING btree ("case_studies_id");
  CREATE INDEX "popups_rels_checklists_id_idx" ON "popups_rels" USING btree ("checklists_id");
  CREATE INDEX "popups_rels_data_sheets_id_idx" ON "popups_rels" USING btree ("data_sheets_id");
  CREATE INDEX "popups_rels_pillar_pages_id_idx" ON "popups_rels" USING btree ("pillar_pages_id");
  CREATE INDEX "popups_rels_webinars_id_idx" ON "popups_rels" USING btree ("webinars_id");
  CREATE INDEX "popups_rels_categories_id_idx" ON "popups_rels" USING btree ("categories_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_popups_fk" FOREIGN KEY ("popups_id") REFERENCES "public"."popups"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_popups_id_idx" ON "payload_locked_documents_rels" USING btree ("popups_id");`)
}

import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_appearance_buttons_background" AS ENUM('solid', 'gradient', 'none');
  CREATE TYPE "public"."enum_appearance_buttons_weight" AS ENUM('300', '400', '500', '600', '700', '800', '900');
  CREATE TYPE "public"."enum_appearance_buttons_transform" AS ENUM('none', 'uppercase', 'lowercase', 'capitalize');
  CREATE TYPE "public"."enum_appearance_buttons_hover_background" AS ENUM('solid', 'gradient', 'none');
  CREATE TYPE "public"."enum_appearance_buttons_active_background" AS ENUM('solid', 'gradient', 'none');
  CREATE TYPE "public"."enum_appearance_headings_kit" AS ENUM('tag:h1', 'tag:h2', 'tag:h3', 'tag:h4', 'tag:h5', 'tag:h6', 'preset:9e55dcf', 'preset:785d0d9', 'preset:24e4453', 'preset:5fcdf08', 'preset:3395753', 'preset:e47f4e7', 'preset:a83993b', 'preset:3c31b70', 'preset:037c947', 'preset:59c646e', 'preset:ceea36a', 'preset:text', 'preset:e16a853', 'preset:4391fed', 'preset:9cb1ba3', 'preset:8ab1264', 'preset:c8809c9', 'preset:2eed91a', 'preset:181da3b');
  CREATE TYPE "public"."enum_appearance_headings_weight" AS ENUM('300', '400', '500', '600', '700', '800', '900');
  CREATE TYPE "public"."enum_appearance_headings_transform" AS ENUM('none', 'uppercase', 'lowercase', 'capitalize');
  CREATE TYPE "public"."enum_appearance_fonts_files_weight" AS ENUM('100', '200', '300', '400', '500', '600', '700', '800', '900');
  CREATE TYPE "public"."enum_appearance_fonts_files_style" AS ENUM('normal', 'italic');
  CREATE TYPE "public"."enum_appearance_fonts_source" AS ENUM('google', 'file', 'site');
  CREATE TYPE "public"."enum_appearance_fonts_fallback" AS ENUM('sans-serif', 'serif', 'monospace');
  CREATE TYPE "public"."enum_appearance_body_weight" AS ENUM('300', '400', '500', '600', '700', '800', '900');
  CREATE TYPE "public"."enum__appearance_v_version_buttons_background" AS ENUM('solid', 'gradient', 'none');
  CREATE TYPE "public"."enum__appearance_v_version_buttons_weight" AS ENUM('300', '400', '500', '600', '700', '800', '900');
  CREATE TYPE "public"."enum__appearance_v_version_buttons_transform" AS ENUM('none', 'uppercase', 'lowercase', 'capitalize');
  CREATE TYPE "public"."enum__appearance_v_version_buttons_hover_background" AS ENUM('solid', 'gradient', 'none');
  CREATE TYPE "public"."enum__appearance_v_version_buttons_active_background" AS ENUM('solid', 'gradient', 'none');
  CREATE TYPE "public"."enum__appearance_v_version_headings_kit" AS ENUM('tag:h1', 'tag:h2', 'tag:h3', 'tag:h4', 'tag:h5', 'tag:h6', 'preset:9e55dcf', 'preset:785d0d9', 'preset:24e4453', 'preset:5fcdf08', 'preset:3395753', 'preset:e47f4e7', 'preset:a83993b', 'preset:3c31b70', 'preset:037c947', 'preset:59c646e', 'preset:ceea36a', 'preset:text', 'preset:e16a853', 'preset:4391fed', 'preset:9cb1ba3', 'preset:8ab1264', 'preset:c8809c9', 'preset:2eed91a', 'preset:181da3b');
  CREATE TYPE "public"."enum__appearance_v_version_headings_weight" AS ENUM('300', '400', '500', '600', '700', '800', '900');
  CREATE TYPE "public"."enum__appearance_v_version_headings_transform" AS ENUM('none', 'uppercase', 'lowercase', 'capitalize');
  CREATE TYPE "public"."enum__appearance_v_version_fonts_files_weight" AS ENUM('100', '200', '300', '400', '500', '600', '700', '800', '900');
  CREATE TYPE "public"."enum__appearance_v_version_fonts_files_style" AS ENUM('normal', 'italic');
  CREATE TYPE "public"."enum__appearance_v_version_fonts_source" AS ENUM('google', 'file', 'site');
  CREATE TYPE "public"."enum__appearance_v_version_fonts_fallback" AS ENUM('sans-serif', 'serif', 'monospace');
  CREATE TYPE "public"."enum__appearance_v_version_body_weight" AS ENUM('300', '400', '500', '600', '700', '800', '900');
  CREATE TABLE "appearance_buttons" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"site_default" boolean,
  	"background" "enum_appearance_buttons_background",
  	"color" varchar,
  	"gradient_from" varchar,
  	"gradient_to" varchar,
  	"text_color" varchar,
  	"border_color" varchar,
  	"gradient_angle" numeric,
  	"border_width" numeric,
  	"radius" numeric,
  	"font" varchar,
  	"weight" "enum_appearance_buttons_weight",
  	"font_size" numeric,
  	"letter_spacing" numeric,
  	"transform" "enum_appearance_buttons_transform",
  	"padding_y" numeric,
  	"padding_x" numeric,
  	"height" numeric,
  	"min_width" numeric,
  	"mobile_full_width" boolean,
  	"hover_background" "enum_appearance_buttons_hover_background",
  	"hover_color" varchar,
  	"hover_gradient_from" varchar,
  	"hover_gradient_to" varchar,
  	"hover_text_color" varchar,
  	"hover_border_color" varchar,
  	"active_background" "enum_appearance_buttons_active_background",
  	"active_color" varchar,
  	"active_gradient_from" varchar,
  	"active_gradient_to" varchar,
  	"active_text_color" varchar,
  	"active_border_color" varchar
  );
  
  CREATE TABLE "appearance_headings" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"kit" "enum_appearance_headings_kit",
  	"font" varchar,
  	"weight" "enum_appearance_headings_weight",
  	"transform" "enum_appearance_headings_transform",
  	"letter_spacing" varchar,
  	"color" varchar,
  	"size" varchar,
  	"line_height" varchar,
  	"size_tablet" varchar,
  	"line_height_tablet" varchar,
  	"size_mobile" varchar,
  	"line_height_mobile" varchar
  );
  
  CREATE TABLE "appearance_colors" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"value" varchar,
  	"kit" varchar
  );
  
  CREATE TABLE "appearance_fonts_files" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"file_id" integer,
  	"weight" "enum_appearance_fonts_files_weight" DEFAULT '400',
  	"style" "enum_appearance_fonts_files_style" DEFAULT 'normal'
  );
  
  CREATE TABLE "appearance_fonts" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"source" "enum_appearance_fonts_source" DEFAULT 'google' NOT NULL,
  	"fallback" "enum_appearance_fonts_fallback" DEFAULT 'sans-serif',
  	"weights" varchar
  );
  
  CREATE TABLE "appearance" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"body_font" varchar DEFAULT 'sans',
  	"body_weight" "enum_appearance_body_weight" DEFAULT '400',
  	"body_size" varchar DEFAULT '1rem',
  	"body_line_height" varchar,
  	"body_color" varchar DEFAULT '#04264D',
  	"body_link_font" varchar DEFAULT 'space',
  	"body_link_color" varchar,
  	"body_link_hover_color" varchar,
  	"layout_content_width" numeric DEFAULT 1240,
  	"layout_content_width_tablet" numeric DEFAULT 900,
  	"layout_content_width_mobile" numeric DEFAULT 767,
  	"layout_widget_space" numeric DEFAULT 16,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_appearance_v_version_buttons" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"site_default" boolean,
  	"background" "enum__appearance_v_version_buttons_background",
  	"color" varchar,
  	"gradient_from" varchar,
  	"gradient_to" varchar,
  	"text_color" varchar,
  	"border_color" varchar,
  	"gradient_angle" numeric,
  	"border_width" numeric,
  	"radius" numeric,
  	"font" varchar,
  	"weight" "enum__appearance_v_version_buttons_weight",
  	"font_size" numeric,
  	"letter_spacing" numeric,
  	"transform" "enum__appearance_v_version_buttons_transform",
  	"padding_y" numeric,
  	"padding_x" numeric,
  	"height" numeric,
  	"min_width" numeric,
  	"mobile_full_width" boolean,
  	"hover_background" "enum__appearance_v_version_buttons_hover_background",
  	"hover_color" varchar,
  	"hover_gradient_from" varchar,
  	"hover_gradient_to" varchar,
  	"hover_text_color" varchar,
  	"hover_border_color" varchar,
  	"active_background" "enum__appearance_v_version_buttons_active_background",
  	"active_color" varchar,
  	"active_gradient_from" varchar,
  	"active_gradient_to" varchar,
  	"active_text_color" varchar,
  	"active_border_color" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_appearance_v_version_headings" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"kit" "enum__appearance_v_version_headings_kit",
  	"font" varchar,
  	"weight" "enum__appearance_v_version_headings_weight",
  	"transform" "enum__appearance_v_version_headings_transform",
  	"letter_spacing" varchar,
  	"color" varchar,
  	"size" varchar,
  	"line_height" varchar,
  	"size_tablet" varchar,
  	"line_height_tablet" varchar,
  	"size_mobile" varchar,
  	"line_height_mobile" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_appearance_v_version_colors" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"value" varchar,
  	"kit" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_appearance_v_version_fonts_files" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"file_id" integer,
  	"weight" "enum__appearance_v_version_fonts_files_weight" DEFAULT '400',
  	"style" "enum__appearance_v_version_fonts_files_style" DEFAULT 'normal',
  	"_uuid" varchar
  );
  
  CREATE TABLE "_appearance_v_version_fonts" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"source" "enum__appearance_v_version_fonts_source" DEFAULT 'google' NOT NULL,
  	"fallback" "enum__appearance_v_version_fonts_fallback" DEFAULT 'sans-serif',
  	"weights" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_appearance_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_body_font" varchar DEFAULT 'sans',
  	"version_body_weight" "enum__appearance_v_version_body_weight" DEFAULT '400',
  	"version_body_size" varchar DEFAULT '1rem',
  	"version_body_line_height" varchar,
  	"version_body_color" varchar DEFAULT '#04264D',
  	"version_body_link_font" varchar DEFAULT 'space',
  	"version_body_link_color" varchar,
  	"version_body_link_hover_color" varchar,
  	"version_layout_content_width" numeric DEFAULT 1240,
  	"version_layout_content_width_tablet" numeric DEFAULT 900,
  	"version_layout_content_width_mobile" numeric DEFAULT 767,
  	"version_layout_widget_space" numeric DEFAULT 16,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "appearance_buttons" ADD CONSTRAINT "appearance_buttons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."appearance"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "appearance_headings" ADD CONSTRAINT "appearance_headings_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."appearance"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "appearance_colors" ADD CONSTRAINT "appearance_colors_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."appearance"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "appearance_fonts_files" ADD CONSTRAINT "appearance_fonts_files_file_id_media_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "appearance_fonts_files" ADD CONSTRAINT "appearance_fonts_files_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."appearance_fonts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "appearance_fonts" ADD CONSTRAINT "appearance_fonts_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."appearance"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_appearance_v_version_buttons" ADD CONSTRAINT "_appearance_v_version_buttons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_appearance_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_appearance_v_version_headings" ADD CONSTRAINT "_appearance_v_version_headings_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_appearance_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_appearance_v_version_colors" ADD CONSTRAINT "_appearance_v_version_colors_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_appearance_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_appearance_v_version_fonts_files" ADD CONSTRAINT "_appearance_v_version_fonts_files_file_id_media_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_appearance_v_version_fonts_files" ADD CONSTRAINT "_appearance_v_version_fonts_files_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_appearance_v_version_fonts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_appearance_v_version_fonts" ADD CONSTRAINT "_appearance_v_version_fonts_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_appearance_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "appearance_buttons_order_idx" ON "appearance_buttons" USING btree ("_order");
  CREATE INDEX "appearance_buttons_parent_id_idx" ON "appearance_buttons" USING btree ("_parent_id");
  CREATE INDEX "appearance_headings_order_idx" ON "appearance_headings" USING btree ("_order");
  CREATE INDEX "appearance_headings_parent_id_idx" ON "appearance_headings" USING btree ("_parent_id");
  CREATE INDEX "appearance_colors_order_idx" ON "appearance_colors" USING btree ("_order");
  CREATE INDEX "appearance_colors_parent_id_idx" ON "appearance_colors" USING btree ("_parent_id");
  CREATE INDEX "appearance_fonts_files_order_idx" ON "appearance_fonts_files" USING btree ("_order");
  CREATE INDEX "appearance_fonts_files_parent_id_idx" ON "appearance_fonts_files" USING btree ("_parent_id");
  CREATE INDEX "appearance_fonts_files_file_idx" ON "appearance_fonts_files" USING btree ("file_id");
  CREATE INDEX "appearance_fonts_order_idx" ON "appearance_fonts" USING btree ("_order");
  CREATE INDEX "appearance_fonts_parent_id_idx" ON "appearance_fonts" USING btree ("_parent_id");
  CREATE INDEX "_appearance_v_version_buttons_order_idx" ON "_appearance_v_version_buttons" USING btree ("_order");
  CREATE INDEX "_appearance_v_version_buttons_parent_id_idx" ON "_appearance_v_version_buttons" USING btree ("_parent_id");
  CREATE INDEX "_appearance_v_version_headings_order_idx" ON "_appearance_v_version_headings" USING btree ("_order");
  CREATE INDEX "_appearance_v_version_headings_parent_id_idx" ON "_appearance_v_version_headings" USING btree ("_parent_id");
  CREATE INDEX "_appearance_v_version_colors_order_idx" ON "_appearance_v_version_colors" USING btree ("_order");
  CREATE INDEX "_appearance_v_version_colors_parent_id_idx" ON "_appearance_v_version_colors" USING btree ("_parent_id");
  CREATE INDEX "_appearance_v_version_fonts_files_order_idx" ON "_appearance_v_version_fonts_files" USING btree ("_order");
  CREATE INDEX "_appearance_v_version_fonts_files_parent_id_idx" ON "_appearance_v_version_fonts_files" USING btree ("_parent_id");
  CREATE INDEX "_appearance_v_version_fonts_files_file_idx" ON "_appearance_v_version_fonts_files" USING btree ("file_id");
  CREATE INDEX "_appearance_v_version_fonts_order_idx" ON "_appearance_v_version_fonts" USING btree ("_order");
  CREATE INDEX "_appearance_v_version_fonts_parent_id_idx" ON "_appearance_v_version_fonts" USING btree ("_parent_id");
  CREATE INDEX "_appearance_v_created_at_idx" ON "_appearance_v" USING btree ("created_at");
  CREATE INDEX "_appearance_v_updated_at_idx" ON "_appearance_v" USING btree ("updated_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "appearance_buttons" CASCADE;
  DROP TABLE "appearance_headings" CASCADE;
  DROP TABLE "appearance_colors" CASCADE;
  DROP TABLE "appearance_fonts_files" CASCADE;
  DROP TABLE "appearance_fonts" CASCADE;
  DROP TABLE "appearance" CASCADE;
  DROP TABLE "_appearance_v_version_buttons" CASCADE;
  DROP TABLE "_appearance_v_version_headings" CASCADE;
  DROP TABLE "_appearance_v_version_colors" CASCADE;
  DROP TABLE "_appearance_v_version_fonts_files" CASCADE;
  DROP TABLE "_appearance_v_version_fonts" CASCADE;
  DROP TABLE "_appearance_v" CASCADE;
  DROP TYPE "public"."enum_appearance_buttons_background";
  DROP TYPE "public"."enum_appearance_buttons_weight";
  DROP TYPE "public"."enum_appearance_buttons_transform";
  DROP TYPE "public"."enum_appearance_buttons_hover_background";
  DROP TYPE "public"."enum_appearance_buttons_active_background";
  DROP TYPE "public"."enum_appearance_headings_kit";
  DROP TYPE "public"."enum_appearance_headings_weight";
  DROP TYPE "public"."enum_appearance_headings_transform";
  DROP TYPE "public"."enum_appearance_fonts_files_weight";
  DROP TYPE "public"."enum_appearance_fonts_files_style";
  DROP TYPE "public"."enum_appearance_fonts_source";
  DROP TYPE "public"."enum_appearance_fonts_fallback";
  DROP TYPE "public"."enum_appearance_body_weight";
  DROP TYPE "public"."enum__appearance_v_version_buttons_background";
  DROP TYPE "public"."enum__appearance_v_version_buttons_weight";
  DROP TYPE "public"."enum__appearance_v_version_buttons_transform";
  DROP TYPE "public"."enum__appearance_v_version_buttons_hover_background";
  DROP TYPE "public"."enum__appearance_v_version_buttons_active_background";
  DROP TYPE "public"."enum__appearance_v_version_headings_kit";
  DROP TYPE "public"."enum__appearance_v_version_headings_weight";
  DROP TYPE "public"."enum__appearance_v_version_headings_transform";
  DROP TYPE "public"."enum__appearance_v_version_fonts_files_weight";
  DROP TYPE "public"."enum__appearance_v_version_fonts_files_style";
  DROP TYPE "public"."enum__appearance_v_version_fonts_source";
  DROP TYPE "public"."enum__appearance_v_version_fonts_fallback";
  DROP TYPE "public"."enum__appearance_v_version_body_weight";`)
}

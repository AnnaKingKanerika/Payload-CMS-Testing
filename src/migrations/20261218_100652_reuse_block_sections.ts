import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_rt_pban_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_rt_hero_slides_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_rt_hero_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_rt_logos_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_rt_flip_tabs_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_rt_flip_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_rt_stack_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_rt_stack_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_rt_tools_tabs_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_rt_tools_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_rt_cases_slides_primary_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_rt_cases_slides_secondary_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_rt_cases_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_rt_cards_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_rt_cards_variant" AS ENUM('industry', 'partner', 'recognition');
  CREATE TYPE "public"."enum_rt_cards_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_rt_testi_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_rt_testi_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_rt_cta_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_rt_cta_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_rt_videos_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_rt_videos_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum_rt_ifeat_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_rt_ifeat_layout" AS ENUM('list', 'cards');
  CREATE TYPE "public"."enum_rt_timg_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_rt_gtab_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_rt_rqform_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_rt_contact_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rt_pban_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rt_hero_v_slides_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__rt_hero_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rt_logos_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rt_flip_v_tabs_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__rt_flip_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rt_stack_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rt_stack_v_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__rt_tools_v_tabs_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__rt_tools_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rt_cases_v_slides_primary_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__rt_cases_v_slides_secondary_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__rt_cases_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rt_cards_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rt_cards_v_variant" AS ENUM('industry', 'partner', 'recognition');
  CREATE TYPE "public"."enum__rt_cards_v_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__rt_testi_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rt_testi_v_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__rt_cta_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rt_cta_v_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__rt_videos_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rt_videos_v_button_style" AS ENUM('blue', 'gradient', 'orange', 'outline');
  CREATE TYPE "public"."enum__rt_ifeat_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rt_ifeat_v_layout" AS ENUM('list', 'cards');
  CREATE TYPE "public"."enum__rt_timg_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rt_gtab_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rt_rqform_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum__rt_contact_v_hide_on" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TABLE "rt_pban_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rt_pban_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rt_pban" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"crumb_label" varchar,
  	"title" varchar,
  	"text" varchar,
  	"image_id" integer,
  	"image_mobile_id" integer,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "rt_hero_slides" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"logo_id" integer,
  	"title" varchar,
  	"text" varchar,
  	"narrow" boolean DEFAULT false,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum_rt_hero_slides_button_style" DEFAULT 'gradient',
  	"button_new_tab" boolean,
  	"video_id" integer,
  	"poster_id" integer
  );
  
  CREATE TABLE "rt_hero_stats" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar,
  	"label" varchar
  );
  
  CREATE TABLE "rt_hero_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rt_hero_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rt_hero" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"autoplay" numeric DEFAULT 8,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "rt_logos_logos" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"height" numeric DEFAULT 67,
  	"url" varchar
  );
  
  CREATE TABLE "rt_logos_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rt_logos_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rt_logos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"per_view_desktop" numeric DEFAULT 8,
  	"per_view_tablet" numeric DEFAULT 2,
  	"per_view_mobile" numeric DEFAULT 3,
  	"speed" numeric DEFAULT 2,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "rt_flip_tabs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"text" varchar,
  	"mobile_text" varchar,
  	"image_id" integer
  );
  
  CREATE TABLE "rt_flip_tabs" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"mobile_label" varchar,
  	"intro_heading" varchar,
  	"intro_text" varchar,
  	"logo_id" integer,
  	"image_id" integer,
  	"visual_html" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum_rt_flip_tabs_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean
  );
  
  CREATE TABLE "rt_flip_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rt_flip_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rt_flip" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"heading_highlight" varchar,
  	"subheading" varchar,
  	"background_id" integer,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "rt_stack_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icon_id" integer,
  	"title" varchar,
  	"text" varchar,
  	"short_text" varchar,
  	"image_id" integer
  );
  
  CREATE TABLE "rt_stack_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rt_stack_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rt_stack" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"heading_highlight" varchar,
  	"mobile_heading" varchar,
  	"mobile_heading_highlight" varchar,
  	"subheading" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum_rt_stack_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "rt_tools_tabs" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"heading" varchar,
  	"text" varchar,
  	"mobile_text" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum_rt_tools_tabs_button_style" DEFAULT 'gradient',
  	"button_new_tab" boolean,
  	"image_id" integer
  );
  
  CREATE TABLE "rt_tools_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rt_tools_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rt_tools" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "rt_cases_slides_stats" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar,
  	"suffix" varchar,
  	"label" varchar
  );
  
  CREATE TABLE "rt_cases_slides" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"title_highlight" varchar,
  	"text" varchar,
  	"primary_button_label" varchar,
  	"primary_button_url" varchar,
  	"primary_button_style" "enum_rt_cases_slides_primary_button_style" DEFAULT 'orange',
  	"primary_button_new_tab" boolean,
  	"secondary_button_label" varchar,
  	"secondary_button_url" varchar,
  	"secondary_button_style" "enum_rt_cases_slides_secondary_button_style" DEFAULT 'outline',
  	"secondary_button_new_tab" boolean,
  	"image_id" integer
  );
  
  CREATE TABLE "rt_cases_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rt_cases_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rt_cases" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar DEFAULT 'Customer Success Stories Across Industries',
  	"background_id" integer,
  	"autoplay" numeric DEFAULT 0,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "rt_cards_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"title" varchar,
  	"text" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "rt_cards_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rt_cards_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rt_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"variant" "enum_rt_cards_variant" DEFAULT 'industry',
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum_rt_cards_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"per_view_desktop" numeric DEFAULT 4,
  	"per_view_tablet" numeric DEFAULT 2,
  	"per_view_mobile" numeric DEFAULT 1,
  	"autoplay" numeric DEFAULT 5,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "rt_testi_photo_columns" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"square" boolean DEFAULT false
  );
  
  CREATE TABLE "rt_testi_testimonials" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"role" varchar,
  	"photo_id" integer,
  	"quote" varchar,
  	"rating" numeric DEFAULT 5,
  	"video_url" varchar,
  	"video_poster_id" integer
  );
  
  CREATE TABLE "rt_testi_reviews" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"platform" varchar,
  	"logo_id" integer,
  	"logo_height" numeric DEFAULT 28,
  	"rating" numeric DEFAULT 5,
  	"count" varchar,
  	"url" varchar,
  	"quote" varchar,
  	"author" varchar,
  	"role" varchar
  );
  
  CREATE TABLE "rt_testi_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rt_testi_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rt_testi" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"heading_highlight" varchar,
  	"per_view_desktop" numeric DEFAULT 3,
  	"per_view_tablet" numeric DEFAULT 2,
  	"per_view_mobile" numeric DEFAULT 1,
  	"autoplay" numeric DEFAULT 2,
  	"reviews_heading" varchar DEFAULT 'Reviews That Speak for Themselves',
  	"reviews_autoplay" numeric DEFAULT 3,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum_rt_testi_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "rt_cta_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rt_cta_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rt_cta" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"mobile_heading" varchar,
  	"text" varchar,
  	"mobile_text" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum_rt_cta_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"image_id" integer,
  	"background_id" integer,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "rt_videos_videos" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"url" varchar,
  	"title" varchar,
  	"poster_id" integer
  );
  
  CREATE TABLE "rt_videos_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rt_videos_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rt_videos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"text" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum_rt_videos_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"autoplay" numeric DEFAULT 2,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "rt_ifeat_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icon_id" integer,
  	"title" varchar,
  	"text" varchar
  );
  
  CREATE TABLE "rt_ifeat_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rt_ifeat_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rt_ifeat" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"layout" "enum_rt_ifeat_layout" DEFAULT 'list',
  	"spacing_top" numeric DEFAULT 80,
  	"spacing_bottom" numeric DEFAULT 80,
  	"spacing_top_mobile" numeric DEFAULT 40,
  	"spacing_bottom_mobile" numeric DEFAULT 40,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "rt_timg_points" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"text" varchar
  );
  
  CREATE TABLE "rt_timg_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rt_timg_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rt_timg" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"intro" varchar,
  	"image_id" integer,
  	"spacing_top" numeric DEFAULT 80,
  	"spacing_bottom" numeric DEFAULT 80,
  	"spacing_top_mobile" numeric DEFAULT 40,
  	"spacing_bottom_mobile" numeric DEFAULT 40,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "rt_gtab_rows" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"text" varchar
  );
  
  CREATE TABLE "rt_gtab_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rt_gtab_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rt_gtab" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"intro" varchar,
  	"item_label" varchar DEFAULT 'Item',
  	"text_label" varchar DEFAULT 'Guideline',
  	"spacing_top" numeric DEFAULT 80,
  	"spacing_bottom" numeric DEFAULT 48,
  	"spacing_top_mobile" numeric DEFAULT 40,
  	"spacing_bottom_mobile" numeric DEFAULT 40,
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "rt_rqform_choices" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar
  );
  
  CREATE TABLE "rt_rqform_thanks_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "rt_rqform_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rt_rqform_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rt_rqform" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"eyebrow" varchar,
  	"heading" varchar,
  	"image_id" integer,
  	"choice_label" varchar DEFAULT 'Select Requirment',
  	"form_name" varchar DEFAULT 'Write for us Form',
  	"button_label" varchar DEFAULT 'Submit',
  	"thanks_title" varchar DEFAULT 'Thanks for your interest!',
  	"thanks_text" varchar DEFAULT 'We will get in touch with you shortly',
  	"connect_label" varchar DEFAULT 'Let’s connect!',
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "rt_contact_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_rt_contact_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "rt_contact" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar DEFAULT 'Let’s Transform Your Business',
  	"image_id" integer,
  	"consent" varchar,
  	"button_label" varchar DEFAULT 'Submit',
  	"form_name" varchar DEFAULT 'Home page',
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_rt_pban_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rt_pban_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rt_pban_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"crumb_label" varchar,
  	"title" varchar,
  	"text" varchar,
  	"image_id" integer,
  	"image_mobile_id" integer,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_rt_hero_v_slides" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"logo_id" integer,
  	"title" varchar,
  	"text" varchar,
  	"narrow" boolean DEFAULT false,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum__rt_hero_v_slides_button_style" DEFAULT 'gradient',
  	"button_new_tab" boolean,
  	"video_id" integer,
  	"poster_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_hero_v_stats" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"value" varchar,
  	"label" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_hero_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rt_hero_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rt_hero_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"autoplay" numeric DEFAULT 8,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_rt_logos_v_logos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"height" numeric DEFAULT 67,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_logos_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rt_logos_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rt_logos_v" (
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
  
  CREATE TABLE "_rt_flip_v_tabs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"text" varchar,
  	"mobile_text" varchar,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_flip_v_tabs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"mobile_label" varchar,
  	"intro_heading" varchar,
  	"intro_text" varchar,
  	"logo_id" integer,
  	"image_id" integer,
  	"visual_html" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum__rt_flip_v_tabs_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_flip_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rt_flip_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rt_flip_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"heading_highlight" varchar,
  	"subheading" varchar,
  	"background_id" integer,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_rt_stack_v_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"icon_id" integer,
  	"title" varchar,
  	"text" varchar,
  	"short_text" varchar,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_stack_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rt_stack_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rt_stack_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"heading_highlight" varchar,
  	"mobile_heading" varchar,
  	"mobile_heading_highlight" varchar,
  	"subheading" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum__rt_stack_v_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_rt_tools_v_tabs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"heading" varchar,
  	"text" varchar,
  	"mobile_text" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum__rt_tools_v_tabs_button_style" DEFAULT 'gradient',
  	"button_new_tab" boolean,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_tools_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rt_tools_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rt_tools_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_rt_cases_v_slides_stats" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"value" varchar,
  	"suffix" varchar,
  	"label" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_cases_v_slides" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"title_highlight" varchar,
  	"text" varchar,
  	"primary_button_label" varchar,
  	"primary_button_url" varchar,
  	"primary_button_style" "enum__rt_cases_v_slides_primary_button_style" DEFAULT 'orange',
  	"primary_button_new_tab" boolean,
  	"secondary_button_label" varchar,
  	"secondary_button_url" varchar,
  	"secondary_button_style" "enum__rt_cases_v_slides_secondary_button_style" DEFAULT 'outline',
  	"secondary_button_new_tab" boolean,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_cases_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rt_cases_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rt_cases_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar DEFAULT 'Customer Success Stories Across Industries',
  	"background_id" integer,
  	"autoplay" numeric DEFAULT 0,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_rt_cards_v_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"title" varchar,
  	"text" varchar,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_cards_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rt_cards_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rt_cards_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"variant" "enum__rt_cards_v_variant" DEFAULT 'industry',
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum__rt_cards_v_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"per_view_desktop" numeric DEFAULT 4,
  	"per_view_tablet" numeric DEFAULT 2,
  	"per_view_mobile" numeric DEFAULT 1,
  	"autoplay" numeric DEFAULT 5,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_rt_testi_v_photo_columns" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"square" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_testi_v_testimonials" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"role" varchar,
  	"photo_id" integer,
  	"quote" varchar,
  	"rating" numeric DEFAULT 5,
  	"video_url" varchar,
  	"video_poster_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_testi_v_reviews" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"platform" varchar,
  	"logo_id" integer,
  	"logo_height" numeric DEFAULT 28,
  	"rating" numeric DEFAULT 5,
  	"count" varchar,
  	"url" varchar,
  	"quote" varchar,
  	"author" varchar,
  	"role" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_testi_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rt_testi_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rt_testi_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"heading_highlight" varchar,
  	"per_view_desktop" numeric DEFAULT 3,
  	"per_view_tablet" numeric DEFAULT 2,
  	"per_view_mobile" numeric DEFAULT 1,
  	"autoplay" numeric DEFAULT 2,
  	"reviews_heading" varchar DEFAULT 'Reviews That Speak for Themselves',
  	"reviews_autoplay" numeric DEFAULT 3,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum__rt_testi_v_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_rt_cta_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rt_cta_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rt_cta_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"mobile_heading" varchar,
  	"text" varchar,
  	"mobile_text" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum__rt_cta_v_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"image_id" integer,
  	"background_id" integer,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_rt_videos_v_videos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"url" varchar,
  	"title" varchar,
  	"poster_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_videos_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rt_videos_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rt_videos_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"text" varchar,
  	"button_label" varchar,
  	"button_url" varchar,
  	"button_style" "enum__rt_videos_v_button_style" DEFAULT 'blue',
  	"button_new_tab" boolean,
  	"autoplay" numeric DEFAULT 2,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_rt_ifeat_v_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"icon_id" integer,
  	"title" varchar,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_ifeat_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rt_ifeat_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rt_ifeat_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"layout" "enum__rt_ifeat_v_layout" DEFAULT 'list',
  	"spacing_top" numeric DEFAULT 80,
  	"spacing_bottom" numeric DEFAULT 80,
  	"spacing_top_mobile" numeric DEFAULT 40,
  	"spacing_bottom_mobile" numeric DEFAULT 40,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_rt_timg_v_points" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_timg_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rt_timg_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rt_timg_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"intro" varchar,
  	"image_id" integer,
  	"spacing_top" numeric DEFAULT 80,
  	"spacing_bottom" numeric DEFAULT 80,
  	"spacing_top_mobile" numeric DEFAULT 40,
  	"spacing_bottom_mobile" numeric DEFAULT 40,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_rt_gtab_v_rows" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_gtab_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rt_gtab_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rt_gtab_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"intro" varchar,
  	"item_label" varchar DEFAULT 'Item',
  	"text_label" varchar DEFAULT 'Guideline',
  	"spacing_top" numeric DEFAULT 80,
  	"spacing_bottom" numeric DEFAULT 48,
  	"spacing_top_mobile" numeric DEFAULT 40,
  	"spacing_bottom_mobile" numeric DEFAULT 40,
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_rt_rqform_v_choices" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_rqform_v_thanks_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_rt_rqform_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rt_rqform_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rt_rqform_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"eyebrow" varchar,
  	"heading" varchar,
  	"image_id" integer,
  	"choice_label" varchar DEFAULT 'Select Requirment',
  	"form_name" varchar DEFAULT 'Write for us Form',
  	"button_label" varchar DEFAULT 'Submit',
  	"thanks_title" varchar DEFAULT 'Thanks for your interest!',
  	"thanks_text" varchar DEFAULT 'We will get in touch with you shortly',
  	"connect_label" varchar DEFAULT 'Let’s connect!',
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_rt_contact_v_hide_on" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__rt_contact_v_hide_on",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_rt_contact_v" (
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
  
  ALTER TABLE "reuse_templates_rels" ADD COLUMN "media_id" integer;
  ALTER TABLE "_reuse_templates_v_rels" ADD COLUMN "media_id" integer;
  ALTER TABLE "rt_pban_hide_on" ADD CONSTRAINT "rt_pban_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rt_pban"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_pban" ADD CONSTRAINT "rt_pban_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_pban" ADD CONSTRAINT "rt_pban_image_mobile_id_media_id_fk" FOREIGN KEY ("image_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_pban" ADD CONSTRAINT "rt_pban_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_hero_slides" ADD CONSTRAINT "rt_hero_slides_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_hero_slides" ADD CONSTRAINT "rt_hero_slides_video_id_media_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_hero_slides" ADD CONSTRAINT "rt_hero_slides_poster_id_media_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_hero_slides" ADD CONSTRAINT "rt_hero_slides_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_hero_stats" ADD CONSTRAINT "rt_hero_stats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_hero_hide_on" ADD CONSTRAINT "rt_hero_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rt_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_hero" ADD CONSTRAINT "rt_hero_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_logos_logos" ADD CONSTRAINT "rt_logos_logos_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_logos_logos" ADD CONSTRAINT "rt_logos_logos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_logos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_logos_hide_on" ADD CONSTRAINT "rt_logos_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rt_logos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_logos" ADD CONSTRAINT "rt_logos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_flip_tabs_items" ADD CONSTRAINT "rt_flip_tabs_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_flip_tabs_items" ADD CONSTRAINT "rt_flip_tabs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_flip_tabs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_flip_tabs" ADD CONSTRAINT "rt_flip_tabs_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_flip_tabs" ADD CONSTRAINT "rt_flip_tabs_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_flip_tabs" ADD CONSTRAINT "rt_flip_tabs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_flip"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_flip_hide_on" ADD CONSTRAINT "rt_flip_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rt_flip"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_flip" ADD CONSTRAINT "rt_flip_background_id_media_id_fk" FOREIGN KEY ("background_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_flip" ADD CONSTRAINT "rt_flip_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_stack_cards" ADD CONSTRAINT "rt_stack_cards_icon_id_media_id_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_stack_cards" ADD CONSTRAINT "rt_stack_cards_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_stack_cards" ADD CONSTRAINT "rt_stack_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_stack"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_stack_hide_on" ADD CONSTRAINT "rt_stack_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rt_stack"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_stack" ADD CONSTRAINT "rt_stack_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_tools_tabs" ADD CONSTRAINT "rt_tools_tabs_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_tools_tabs" ADD CONSTRAINT "rt_tools_tabs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_tools"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_tools_hide_on" ADD CONSTRAINT "rt_tools_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rt_tools"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_tools" ADD CONSTRAINT "rt_tools_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_cases_slides_stats" ADD CONSTRAINT "rt_cases_slides_stats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_cases_slides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_cases_slides" ADD CONSTRAINT "rt_cases_slides_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_cases_slides" ADD CONSTRAINT "rt_cases_slides_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_cases"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_cases_hide_on" ADD CONSTRAINT "rt_cases_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rt_cases"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_cases" ADD CONSTRAINT "rt_cases_background_id_media_id_fk" FOREIGN KEY ("background_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_cases" ADD CONSTRAINT "rt_cases_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_cards_cards" ADD CONSTRAINT "rt_cards_cards_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_cards_cards" ADD CONSTRAINT "rt_cards_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_cards"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_cards_hide_on" ADD CONSTRAINT "rt_cards_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rt_cards"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_cards" ADD CONSTRAINT "rt_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_testi_photo_columns" ADD CONSTRAINT "rt_testi_photo_columns_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_testi"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_testi_testimonials" ADD CONSTRAINT "rt_testi_testimonials_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_testi_testimonials" ADD CONSTRAINT "rt_testi_testimonials_video_poster_id_media_id_fk" FOREIGN KEY ("video_poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_testi_testimonials" ADD CONSTRAINT "rt_testi_testimonials_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_testi"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_testi_reviews" ADD CONSTRAINT "rt_testi_reviews_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_testi_reviews" ADD CONSTRAINT "rt_testi_reviews_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_testi"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_testi_hide_on" ADD CONSTRAINT "rt_testi_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rt_testi"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_testi" ADD CONSTRAINT "rt_testi_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_cta_hide_on" ADD CONSTRAINT "rt_cta_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rt_cta"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_cta" ADD CONSTRAINT "rt_cta_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_cta" ADD CONSTRAINT "rt_cta_background_id_media_id_fk" FOREIGN KEY ("background_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_cta" ADD CONSTRAINT "rt_cta_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_videos_videos" ADD CONSTRAINT "rt_videos_videos_poster_id_media_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_videos_videos" ADD CONSTRAINT "rt_videos_videos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_videos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_videos_hide_on" ADD CONSTRAINT "rt_videos_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rt_videos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_videos" ADD CONSTRAINT "rt_videos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_ifeat_items" ADD CONSTRAINT "rt_ifeat_items_icon_id_media_id_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_ifeat_items" ADD CONSTRAINT "rt_ifeat_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_ifeat"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_ifeat_hide_on" ADD CONSTRAINT "rt_ifeat_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rt_ifeat"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_ifeat" ADD CONSTRAINT "rt_ifeat_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_timg_points" ADD CONSTRAINT "rt_timg_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_timg"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_timg_hide_on" ADD CONSTRAINT "rt_timg_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rt_timg"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_timg" ADD CONSTRAINT "rt_timg_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_timg" ADD CONSTRAINT "rt_timg_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_gtab_rows" ADD CONSTRAINT "rt_gtab_rows_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_gtab"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_gtab_hide_on" ADD CONSTRAINT "rt_gtab_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rt_gtab"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_gtab" ADD CONSTRAINT "rt_gtab_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_rqform_choices" ADD CONSTRAINT "rt_rqform_choices_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_rqform"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_rqform_thanks_links" ADD CONSTRAINT "rt_rqform_thanks_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rt_rqform"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_rqform_hide_on" ADD CONSTRAINT "rt_rqform_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rt_rqform"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_rqform" ADD CONSTRAINT "rt_rqform_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_rqform" ADD CONSTRAINT "rt_rqform_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_contact_hide_on" ADD CONSTRAINT "rt_contact_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rt_contact"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rt_contact" ADD CONSTRAINT "rt_contact_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_contact" ADD CONSTRAINT "rt_contact_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_pban_v_hide_on" ADD CONSTRAINT "_rt_pban_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rt_pban_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_pban_v" ADD CONSTRAINT "_rt_pban_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_pban_v" ADD CONSTRAINT "_rt_pban_v_image_mobile_id_media_id_fk" FOREIGN KEY ("image_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_pban_v" ADD CONSTRAINT "_rt_pban_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_hero_v_slides" ADD CONSTRAINT "_rt_hero_v_slides_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_hero_v_slides" ADD CONSTRAINT "_rt_hero_v_slides_video_id_media_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_hero_v_slides" ADD CONSTRAINT "_rt_hero_v_slides_poster_id_media_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_hero_v_slides" ADD CONSTRAINT "_rt_hero_v_slides_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_hero_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_hero_v_stats" ADD CONSTRAINT "_rt_hero_v_stats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_hero_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_hero_v_hide_on" ADD CONSTRAINT "_rt_hero_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rt_hero_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_hero_v" ADD CONSTRAINT "_rt_hero_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_logos_v_logos" ADD CONSTRAINT "_rt_logos_v_logos_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_logos_v_logos" ADD CONSTRAINT "_rt_logos_v_logos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_logos_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_logos_v_hide_on" ADD CONSTRAINT "_rt_logos_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rt_logos_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_logos_v" ADD CONSTRAINT "_rt_logos_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_flip_v_tabs_items" ADD CONSTRAINT "_rt_flip_v_tabs_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_flip_v_tabs_items" ADD CONSTRAINT "_rt_flip_v_tabs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_flip_v_tabs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_flip_v_tabs" ADD CONSTRAINT "_rt_flip_v_tabs_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_flip_v_tabs" ADD CONSTRAINT "_rt_flip_v_tabs_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_flip_v_tabs" ADD CONSTRAINT "_rt_flip_v_tabs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_flip_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_flip_v_hide_on" ADD CONSTRAINT "_rt_flip_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rt_flip_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_flip_v" ADD CONSTRAINT "_rt_flip_v_background_id_media_id_fk" FOREIGN KEY ("background_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_flip_v" ADD CONSTRAINT "_rt_flip_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_stack_v_cards" ADD CONSTRAINT "_rt_stack_v_cards_icon_id_media_id_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_stack_v_cards" ADD CONSTRAINT "_rt_stack_v_cards_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_stack_v_cards" ADD CONSTRAINT "_rt_stack_v_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_stack_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_stack_v_hide_on" ADD CONSTRAINT "_rt_stack_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rt_stack_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_stack_v" ADD CONSTRAINT "_rt_stack_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_tools_v_tabs" ADD CONSTRAINT "_rt_tools_v_tabs_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_tools_v_tabs" ADD CONSTRAINT "_rt_tools_v_tabs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_tools_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_tools_v_hide_on" ADD CONSTRAINT "_rt_tools_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rt_tools_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_tools_v" ADD CONSTRAINT "_rt_tools_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_cases_v_slides_stats" ADD CONSTRAINT "_rt_cases_v_slides_stats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_cases_v_slides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_cases_v_slides" ADD CONSTRAINT "_rt_cases_v_slides_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_cases_v_slides" ADD CONSTRAINT "_rt_cases_v_slides_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_cases_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_cases_v_hide_on" ADD CONSTRAINT "_rt_cases_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rt_cases_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_cases_v" ADD CONSTRAINT "_rt_cases_v_background_id_media_id_fk" FOREIGN KEY ("background_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_cases_v" ADD CONSTRAINT "_rt_cases_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_cards_v_cards" ADD CONSTRAINT "_rt_cards_v_cards_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_cards_v_cards" ADD CONSTRAINT "_rt_cards_v_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_cards_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_cards_v_hide_on" ADD CONSTRAINT "_rt_cards_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rt_cards_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_cards_v" ADD CONSTRAINT "_rt_cards_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_testi_v_photo_columns" ADD CONSTRAINT "_rt_testi_v_photo_columns_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_testi_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_testi_v_testimonials" ADD CONSTRAINT "_rt_testi_v_testimonials_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_testi_v_testimonials" ADD CONSTRAINT "_rt_testi_v_testimonials_video_poster_id_media_id_fk" FOREIGN KEY ("video_poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_testi_v_testimonials" ADD CONSTRAINT "_rt_testi_v_testimonials_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_testi_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_testi_v_reviews" ADD CONSTRAINT "_rt_testi_v_reviews_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_testi_v_reviews" ADD CONSTRAINT "_rt_testi_v_reviews_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_testi_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_testi_v_hide_on" ADD CONSTRAINT "_rt_testi_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rt_testi_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_testi_v" ADD CONSTRAINT "_rt_testi_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_cta_v_hide_on" ADD CONSTRAINT "_rt_cta_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rt_cta_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_cta_v" ADD CONSTRAINT "_rt_cta_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_cta_v" ADD CONSTRAINT "_rt_cta_v_background_id_media_id_fk" FOREIGN KEY ("background_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_cta_v" ADD CONSTRAINT "_rt_cta_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_videos_v_videos" ADD CONSTRAINT "_rt_videos_v_videos_poster_id_media_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_videos_v_videos" ADD CONSTRAINT "_rt_videos_v_videos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_videos_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_videos_v_hide_on" ADD CONSTRAINT "_rt_videos_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rt_videos_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_videos_v" ADD CONSTRAINT "_rt_videos_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_ifeat_v_items" ADD CONSTRAINT "_rt_ifeat_v_items_icon_id_media_id_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_ifeat_v_items" ADD CONSTRAINT "_rt_ifeat_v_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_ifeat_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_ifeat_v_hide_on" ADD CONSTRAINT "_rt_ifeat_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rt_ifeat_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_ifeat_v" ADD CONSTRAINT "_rt_ifeat_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_timg_v_points" ADD CONSTRAINT "_rt_timg_v_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_timg_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_timg_v_hide_on" ADD CONSTRAINT "_rt_timg_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rt_timg_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_timg_v" ADD CONSTRAINT "_rt_timg_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_timg_v" ADD CONSTRAINT "_rt_timg_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_gtab_v_rows" ADD CONSTRAINT "_rt_gtab_v_rows_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_gtab_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_gtab_v_hide_on" ADD CONSTRAINT "_rt_gtab_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rt_gtab_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_gtab_v" ADD CONSTRAINT "_rt_gtab_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_rqform_v_choices" ADD CONSTRAINT "_rt_rqform_v_choices_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_rqform_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_rqform_v_thanks_links" ADD CONSTRAINT "_rt_rqform_v_thanks_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_rt_rqform_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_rqform_v_hide_on" ADD CONSTRAINT "_rt_rqform_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rt_rqform_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_rqform_v" ADD CONSTRAINT "_rt_rqform_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_rqform_v" ADD CONSTRAINT "_rt_rqform_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_contact_v_hide_on" ADD CONSTRAINT "_rt_contact_v_hide_on_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_rt_contact_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_contact_v" ADD CONSTRAINT "_rt_contact_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_contact_v" ADD CONSTRAINT "_rt_contact_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "rt_pban_hide_on_order_idx" ON "rt_pban_hide_on" USING btree ("order");
  CREATE INDEX "rt_pban_hide_on_parent_idx" ON "rt_pban_hide_on" USING btree ("parent_id");
  CREATE INDEX "rt_pban_order_idx" ON "rt_pban" USING btree ("_order");
  CREATE INDEX "rt_pban_parent_id_idx" ON "rt_pban" USING btree ("_parent_id");
  CREATE INDEX "rt_pban_path_idx" ON "rt_pban" USING btree ("_path");
  CREATE INDEX "rt_pban_image_idx" ON "rt_pban" USING btree ("image_id");
  CREATE INDEX "rt_pban_image_mobile_idx" ON "rt_pban" USING btree ("image_mobile_id");
  CREATE INDEX "rt_hero_slides_order_idx" ON "rt_hero_slides" USING btree ("_order");
  CREATE INDEX "rt_hero_slides_parent_id_idx" ON "rt_hero_slides" USING btree ("_parent_id");
  CREATE INDEX "rt_hero_slides_logo_idx" ON "rt_hero_slides" USING btree ("logo_id");
  CREATE INDEX "rt_hero_slides_video_idx" ON "rt_hero_slides" USING btree ("video_id");
  CREATE INDEX "rt_hero_slides_poster_idx" ON "rt_hero_slides" USING btree ("poster_id");
  CREATE INDEX "rt_hero_stats_order_idx" ON "rt_hero_stats" USING btree ("_order");
  CREATE INDEX "rt_hero_stats_parent_id_idx" ON "rt_hero_stats" USING btree ("_parent_id");
  CREATE INDEX "rt_hero_hide_on_order_idx" ON "rt_hero_hide_on" USING btree ("order");
  CREATE INDEX "rt_hero_hide_on_parent_idx" ON "rt_hero_hide_on" USING btree ("parent_id");
  CREATE INDEX "rt_hero_order_idx" ON "rt_hero" USING btree ("_order");
  CREATE INDEX "rt_hero_parent_id_idx" ON "rt_hero" USING btree ("_parent_id");
  CREATE INDEX "rt_hero_path_idx" ON "rt_hero" USING btree ("_path");
  CREATE INDEX "rt_logos_logos_order_idx" ON "rt_logos_logos" USING btree ("_order");
  CREATE INDEX "rt_logos_logos_parent_id_idx" ON "rt_logos_logos" USING btree ("_parent_id");
  CREATE INDEX "rt_logos_logos_image_idx" ON "rt_logos_logos" USING btree ("image_id");
  CREATE INDEX "rt_logos_hide_on_order_idx" ON "rt_logos_hide_on" USING btree ("order");
  CREATE INDEX "rt_logos_hide_on_parent_idx" ON "rt_logos_hide_on" USING btree ("parent_id");
  CREATE INDEX "rt_logos_order_idx" ON "rt_logos" USING btree ("_order");
  CREATE INDEX "rt_logos_parent_id_idx" ON "rt_logos" USING btree ("_parent_id");
  CREATE INDEX "rt_logos_path_idx" ON "rt_logos" USING btree ("_path");
  CREATE INDEX "rt_flip_tabs_items_order_idx" ON "rt_flip_tabs_items" USING btree ("_order");
  CREATE INDEX "rt_flip_tabs_items_parent_id_idx" ON "rt_flip_tabs_items" USING btree ("_parent_id");
  CREATE INDEX "rt_flip_tabs_items_image_idx" ON "rt_flip_tabs_items" USING btree ("image_id");
  CREATE INDEX "rt_flip_tabs_order_idx" ON "rt_flip_tabs" USING btree ("_order");
  CREATE INDEX "rt_flip_tabs_parent_id_idx" ON "rt_flip_tabs" USING btree ("_parent_id");
  CREATE INDEX "rt_flip_tabs_logo_idx" ON "rt_flip_tabs" USING btree ("logo_id");
  CREATE INDEX "rt_flip_tabs_image_idx" ON "rt_flip_tabs" USING btree ("image_id");
  CREATE INDEX "rt_flip_hide_on_order_idx" ON "rt_flip_hide_on" USING btree ("order");
  CREATE INDEX "rt_flip_hide_on_parent_idx" ON "rt_flip_hide_on" USING btree ("parent_id");
  CREATE INDEX "rt_flip_order_idx" ON "rt_flip" USING btree ("_order");
  CREATE INDEX "rt_flip_parent_id_idx" ON "rt_flip" USING btree ("_parent_id");
  CREATE INDEX "rt_flip_path_idx" ON "rt_flip" USING btree ("_path");
  CREATE INDEX "rt_flip_background_idx" ON "rt_flip" USING btree ("background_id");
  CREATE INDEX "rt_stack_cards_order_idx" ON "rt_stack_cards" USING btree ("_order");
  CREATE INDEX "rt_stack_cards_parent_id_idx" ON "rt_stack_cards" USING btree ("_parent_id");
  CREATE INDEX "rt_stack_cards_icon_idx" ON "rt_stack_cards" USING btree ("icon_id");
  CREATE INDEX "rt_stack_cards_image_idx" ON "rt_stack_cards" USING btree ("image_id");
  CREATE INDEX "rt_stack_hide_on_order_idx" ON "rt_stack_hide_on" USING btree ("order");
  CREATE INDEX "rt_stack_hide_on_parent_idx" ON "rt_stack_hide_on" USING btree ("parent_id");
  CREATE INDEX "rt_stack_order_idx" ON "rt_stack" USING btree ("_order");
  CREATE INDEX "rt_stack_parent_id_idx" ON "rt_stack" USING btree ("_parent_id");
  CREATE INDEX "rt_stack_path_idx" ON "rt_stack" USING btree ("_path");
  CREATE INDEX "rt_tools_tabs_order_idx" ON "rt_tools_tabs" USING btree ("_order");
  CREATE INDEX "rt_tools_tabs_parent_id_idx" ON "rt_tools_tabs" USING btree ("_parent_id");
  CREATE INDEX "rt_tools_tabs_image_idx" ON "rt_tools_tabs" USING btree ("image_id");
  CREATE INDEX "rt_tools_hide_on_order_idx" ON "rt_tools_hide_on" USING btree ("order");
  CREATE INDEX "rt_tools_hide_on_parent_idx" ON "rt_tools_hide_on" USING btree ("parent_id");
  CREATE INDEX "rt_tools_order_idx" ON "rt_tools" USING btree ("_order");
  CREATE INDEX "rt_tools_parent_id_idx" ON "rt_tools" USING btree ("_parent_id");
  CREATE INDEX "rt_tools_path_idx" ON "rt_tools" USING btree ("_path");
  CREATE INDEX "rt_cases_slides_stats_order_idx" ON "rt_cases_slides_stats" USING btree ("_order");
  CREATE INDEX "rt_cases_slides_stats_parent_id_idx" ON "rt_cases_slides_stats" USING btree ("_parent_id");
  CREATE INDEX "rt_cases_slides_order_idx" ON "rt_cases_slides" USING btree ("_order");
  CREATE INDEX "rt_cases_slides_parent_id_idx" ON "rt_cases_slides" USING btree ("_parent_id");
  CREATE INDEX "rt_cases_slides_image_idx" ON "rt_cases_slides" USING btree ("image_id");
  CREATE INDEX "rt_cases_hide_on_order_idx" ON "rt_cases_hide_on" USING btree ("order");
  CREATE INDEX "rt_cases_hide_on_parent_idx" ON "rt_cases_hide_on" USING btree ("parent_id");
  CREATE INDEX "rt_cases_order_idx" ON "rt_cases" USING btree ("_order");
  CREATE INDEX "rt_cases_parent_id_idx" ON "rt_cases" USING btree ("_parent_id");
  CREATE INDEX "rt_cases_path_idx" ON "rt_cases" USING btree ("_path");
  CREATE INDEX "rt_cases_background_idx" ON "rt_cases" USING btree ("background_id");
  CREATE INDEX "rt_cards_cards_order_idx" ON "rt_cards_cards" USING btree ("_order");
  CREATE INDEX "rt_cards_cards_parent_id_idx" ON "rt_cards_cards" USING btree ("_parent_id");
  CREATE INDEX "rt_cards_cards_image_idx" ON "rt_cards_cards" USING btree ("image_id");
  CREATE INDEX "rt_cards_hide_on_order_idx" ON "rt_cards_hide_on" USING btree ("order");
  CREATE INDEX "rt_cards_hide_on_parent_idx" ON "rt_cards_hide_on" USING btree ("parent_id");
  CREATE INDEX "rt_cards_order_idx" ON "rt_cards" USING btree ("_order");
  CREATE INDEX "rt_cards_parent_id_idx" ON "rt_cards" USING btree ("_parent_id");
  CREATE INDEX "rt_cards_path_idx" ON "rt_cards" USING btree ("_path");
  CREATE INDEX "rt_testi_photo_columns_order_idx" ON "rt_testi_photo_columns" USING btree ("_order");
  CREATE INDEX "rt_testi_photo_columns_parent_id_idx" ON "rt_testi_photo_columns" USING btree ("_parent_id");
  CREATE INDEX "rt_testi_testimonials_order_idx" ON "rt_testi_testimonials" USING btree ("_order");
  CREATE INDEX "rt_testi_testimonials_parent_id_idx" ON "rt_testi_testimonials" USING btree ("_parent_id");
  CREATE INDEX "rt_testi_testimonials_photo_idx" ON "rt_testi_testimonials" USING btree ("photo_id");
  CREATE INDEX "rt_testi_testimonials_video_poster_idx" ON "rt_testi_testimonials" USING btree ("video_poster_id");
  CREATE INDEX "rt_testi_reviews_order_idx" ON "rt_testi_reviews" USING btree ("_order");
  CREATE INDEX "rt_testi_reviews_parent_id_idx" ON "rt_testi_reviews" USING btree ("_parent_id");
  CREATE INDEX "rt_testi_reviews_logo_idx" ON "rt_testi_reviews" USING btree ("logo_id");
  CREATE INDEX "rt_testi_hide_on_order_idx" ON "rt_testi_hide_on" USING btree ("order");
  CREATE INDEX "rt_testi_hide_on_parent_idx" ON "rt_testi_hide_on" USING btree ("parent_id");
  CREATE INDEX "rt_testi_order_idx" ON "rt_testi" USING btree ("_order");
  CREATE INDEX "rt_testi_parent_id_idx" ON "rt_testi" USING btree ("_parent_id");
  CREATE INDEX "rt_testi_path_idx" ON "rt_testi" USING btree ("_path");
  CREATE INDEX "rt_cta_hide_on_order_idx" ON "rt_cta_hide_on" USING btree ("order");
  CREATE INDEX "rt_cta_hide_on_parent_idx" ON "rt_cta_hide_on" USING btree ("parent_id");
  CREATE INDEX "rt_cta_order_idx" ON "rt_cta" USING btree ("_order");
  CREATE INDEX "rt_cta_parent_id_idx" ON "rt_cta" USING btree ("_parent_id");
  CREATE INDEX "rt_cta_path_idx" ON "rt_cta" USING btree ("_path");
  CREATE INDEX "rt_cta_image_idx" ON "rt_cta" USING btree ("image_id");
  CREATE INDEX "rt_cta_background_idx" ON "rt_cta" USING btree ("background_id");
  CREATE INDEX "rt_videos_videos_order_idx" ON "rt_videos_videos" USING btree ("_order");
  CREATE INDEX "rt_videos_videos_parent_id_idx" ON "rt_videos_videos" USING btree ("_parent_id");
  CREATE INDEX "rt_videos_videos_poster_idx" ON "rt_videos_videos" USING btree ("poster_id");
  CREATE INDEX "rt_videos_hide_on_order_idx" ON "rt_videos_hide_on" USING btree ("order");
  CREATE INDEX "rt_videos_hide_on_parent_idx" ON "rt_videos_hide_on" USING btree ("parent_id");
  CREATE INDEX "rt_videos_order_idx" ON "rt_videos" USING btree ("_order");
  CREATE INDEX "rt_videos_parent_id_idx" ON "rt_videos" USING btree ("_parent_id");
  CREATE INDEX "rt_videos_path_idx" ON "rt_videos" USING btree ("_path");
  CREATE INDEX "rt_ifeat_items_order_idx" ON "rt_ifeat_items" USING btree ("_order");
  CREATE INDEX "rt_ifeat_items_parent_id_idx" ON "rt_ifeat_items" USING btree ("_parent_id");
  CREATE INDEX "rt_ifeat_items_icon_idx" ON "rt_ifeat_items" USING btree ("icon_id");
  CREATE INDEX "rt_ifeat_hide_on_order_idx" ON "rt_ifeat_hide_on" USING btree ("order");
  CREATE INDEX "rt_ifeat_hide_on_parent_idx" ON "rt_ifeat_hide_on" USING btree ("parent_id");
  CREATE INDEX "rt_ifeat_order_idx" ON "rt_ifeat" USING btree ("_order");
  CREATE INDEX "rt_ifeat_parent_id_idx" ON "rt_ifeat" USING btree ("_parent_id");
  CREATE INDEX "rt_ifeat_path_idx" ON "rt_ifeat" USING btree ("_path");
  CREATE INDEX "rt_timg_points_order_idx" ON "rt_timg_points" USING btree ("_order");
  CREATE INDEX "rt_timg_points_parent_id_idx" ON "rt_timg_points" USING btree ("_parent_id");
  CREATE INDEX "rt_timg_hide_on_order_idx" ON "rt_timg_hide_on" USING btree ("order");
  CREATE INDEX "rt_timg_hide_on_parent_idx" ON "rt_timg_hide_on" USING btree ("parent_id");
  CREATE INDEX "rt_timg_order_idx" ON "rt_timg" USING btree ("_order");
  CREATE INDEX "rt_timg_parent_id_idx" ON "rt_timg" USING btree ("_parent_id");
  CREATE INDEX "rt_timg_path_idx" ON "rt_timg" USING btree ("_path");
  CREATE INDEX "rt_timg_image_idx" ON "rt_timg" USING btree ("image_id");
  CREATE INDEX "rt_gtab_rows_order_idx" ON "rt_gtab_rows" USING btree ("_order");
  CREATE INDEX "rt_gtab_rows_parent_id_idx" ON "rt_gtab_rows" USING btree ("_parent_id");
  CREATE INDEX "rt_gtab_hide_on_order_idx" ON "rt_gtab_hide_on" USING btree ("order");
  CREATE INDEX "rt_gtab_hide_on_parent_idx" ON "rt_gtab_hide_on" USING btree ("parent_id");
  CREATE INDEX "rt_gtab_order_idx" ON "rt_gtab" USING btree ("_order");
  CREATE INDEX "rt_gtab_parent_id_idx" ON "rt_gtab" USING btree ("_parent_id");
  CREATE INDEX "rt_gtab_path_idx" ON "rt_gtab" USING btree ("_path");
  CREATE INDEX "rt_rqform_choices_order_idx" ON "rt_rqform_choices" USING btree ("_order");
  CREATE INDEX "rt_rqform_choices_parent_id_idx" ON "rt_rqform_choices" USING btree ("_parent_id");
  CREATE INDEX "rt_rqform_thanks_links_order_idx" ON "rt_rqform_thanks_links" USING btree ("_order");
  CREATE INDEX "rt_rqform_thanks_links_parent_id_idx" ON "rt_rqform_thanks_links" USING btree ("_parent_id");
  CREATE INDEX "rt_rqform_hide_on_order_idx" ON "rt_rqform_hide_on" USING btree ("order");
  CREATE INDEX "rt_rqform_hide_on_parent_idx" ON "rt_rqform_hide_on" USING btree ("parent_id");
  CREATE INDEX "rt_rqform_order_idx" ON "rt_rqform" USING btree ("_order");
  CREATE INDEX "rt_rqform_parent_id_idx" ON "rt_rqform" USING btree ("_parent_id");
  CREATE INDEX "rt_rqform_path_idx" ON "rt_rqform" USING btree ("_path");
  CREATE INDEX "rt_rqform_image_idx" ON "rt_rqform" USING btree ("image_id");
  CREATE INDEX "rt_contact_hide_on_order_idx" ON "rt_contact_hide_on" USING btree ("order");
  CREATE INDEX "rt_contact_hide_on_parent_idx" ON "rt_contact_hide_on" USING btree ("parent_id");
  CREATE INDEX "rt_contact_order_idx" ON "rt_contact" USING btree ("_order");
  CREATE INDEX "rt_contact_parent_id_idx" ON "rt_contact" USING btree ("_parent_id");
  CREATE INDEX "rt_contact_path_idx" ON "rt_contact" USING btree ("_path");
  CREATE INDEX "rt_contact_image_idx" ON "rt_contact" USING btree ("image_id");
  CREATE INDEX "_rt_pban_v_hide_on_order_idx" ON "_rt_pban_v_hide_on" USING btree ("order");
  CREATE INDEX "_rt_pban_v_hide_on_parent_idx" ON "_rt_pban_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rt_pban_v_order_idx" ON "_rt_pban_v" USING btree ("_order");
  CREATE INDEX "_rt_pban_v_parent_id_idx" ON "_rt_pban_v" USING btree ("_parent_id");
  CREATE INDEX "_rt_pban_v_path_idx" ON "_rt_pban_v" USING btree ("_path");
  CREATE INDEX "_rt_pban_v_image_idx" ON "_rt_pban_v" USING btree ("image_id");
  CREATE INDEX "_rt_pban_v_image_mobile_idx" ON "_rt_pban_v" USING btree ("image_mobile_id");
  CREATE INDEX "_rt_hero_v_slides_order_idx" ON "_rt_hero_v_slides" USING btree ("_order");
  CREATE INDEX "_rt_hero_v_slides_parent_id_idx" ON "_rt_hero_v_slides" USING btree ("_parent_id");
  CREATE INDEX "_rt_hero_v_slides_logo_idx" ON "_rt_hero_v_slides" USING btree ("logo_id");
  CREATE INDEX "_rt_hero_v_slides_video_idx" ON "_rt_hero_v_slides" USING btree ("video_id");
  CREATE INDEX "_rt_hero_v_slides_poster_idx" ON "_rt_hero_v_slides" USING btree ("poster_id");
  CREATE INDEX "_rt_hero_v_stats_order_idx" ON "_rt_hero_v_stats" USING btree ("_order");
  CREATE INDEX "_rt_hero_v_stats_parent_id_idx" ON "_rt_hero_v_stats" USING btree ("_parent_id");
  CREATE INDEX "_rt_hero_v_hide_on_order_idx" ON "_rt_hero_v_hide_on" USING btree ("order");
  CREATE INDEX "_rt_hero_v_hide_on_parent_idx" ON "_rt_hero_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rt_hero_v_order_idx" ON "_rt_hero_v" USING btree ("_order");
  CREATE INDEX "_rt_hero_v_parent_id_idx" ON "_rt_hero_v" USING btree ("_parent_id");
  CREATE INDEX "_rt_hero_v_path_idx" ON "_rt_hero_v" USING btree ("_path");
  CREATE INDEX "_rt_logos_v_logos_order_idx" ON "_rt_logos_v_logos" USING btree ("_order");
  CREATE INDEX "_rt_logos_v_logos_parent_id_idx" ON "_rt_logos_v_logos" USING btree ("_parent_id");
  CREATE INDEX "_rt_logos_v_logos_image_idx" ON "_rt_logos_v_logos" USING btree ("image_id");
  CREATE INDEX "_rt_logos_v_hide_on_order_idx" ON "_rt_logos_v_hide_on" USING btree ("order");
  CREATE INDEX "_rt_logos_v_hide_on_parent_idx" ON "_rt_logos_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rt_logos_v_order_idx" ON "_rt_logos_v" USING btree ("_order");
  CREATE INDEX "_rt_logos_v_parent_id_idx" ON "_rt_logos_v" USING btree ("_parent_id");
  CREATE INDEX "_rt_logos_v_path_idx" ON "_rt_logos_v" USING btree ("_path");
  CREATE INDEX "_rt_flip_v_tabs_items_order_idx" ON "_rt_flip_v_tabs_items" USING btree ("_order");
  CREATE INDEX "_rt_flip_v_tabs_items_parent_id_idx" ON "_rt_flip_v_tabs_items" USING btree ("_parent_id");
  CREATE INDEX "_rt_flip_v_tabs_items_image_idx" ON "_rt_flip_v_tabs_items" USING btree ("image_id");
  CREATE INDEX "_rt_flip_v_tabs_order_idx" ON "_rt_flip_v_tabs" USING btree ("_order");
  CREATE INDEX "_rt_flip_v_tabs_parent_id_idx" ON "_rt_flip_v_tabs" USING btree ("_parent_id");
  CREATE INDEX "_rt_flip_v_tabs_logo_idx" ON "_rt_flip_v_tabs" USING btree ("logo_id");
  CREATE INDEX "_rt_flip_v_tabs_image_idx" ON "_rt_flip_v_tabs" USING btree ("image_id");
  CREATE INDEX "_rt_flip_v_hide_on_order_idx" ON "_rt_flip_v_hide_on" USING btree ("order");
  CREATE INDEX "_rt_flip_v_hide_on_parent_idx" ON "_rt_flip_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rt_flip_v_order_idx" ON "_rt_flip_v" USING btree ("_order");
  CREATE INDEX "_rt_flip_v_parent_id_idx" ON "_rt_flip_v" USING btree ("_parent_id");
  CREATE INDEX "_rt_flip_v_path_idx" ON "_rt_flip_v" USING btree ("_path");
  CREATE INDEX "_rt_flip_v_background_idx" ON "_rt_flip_v" USING btree ("background_id");
  CREATE INDEX "_rt_stack_v_cards_order_idx" ON "_rt_stack_v_cards" USING btree ("_order");
  CREATE INDEX "_rt_stack_v_cards_parent_id_idx" ON "_rt_stack_v_cards" USING btree ("_parent_id");
  CREATE INDEX "_rt_stack_v_cards_icon_idx" ON "_rt_stack_v_cards" USING btree ("icon_id");
  CREATE INDEX "_rt_stack_v_cards_image_idx" ON "_rt_stack_v_cards" USING btree ("image_id");
  CREATE INDEX "_rt_stack_v_hide_on_order_idx" ON "_rt_stack_v_hide_on" USING btree ("order");
  CREATE INDEX "_rt_stack_v_hide_on_parent_idx" ON "_rt_stack_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rt_stack_v_order_idx" ON "_rt_stack_v" USING btree ("_order");
  CREATE INDEX "_rt_stack_v_parent_id_idx" ON "_rt_stack_v" USING btree ("_parent_id");
  CREATE INDEX "_rt_stack_v_path_idx" ON "_rt_stack_v" USING btree ("_path");
  CREATE INDEX "_rt_tools_v_tabs_order_idx" ON "_rt_tools_v_tabs" USING btree ("_order");
  CREATE INDEX "_rt_tools_v_tabs_parent_id_idx" ON "_rt_tools_v_tabs" USING btree ("_parent_id");
  CREATE INDEX "_rt_tools_v_tabs_image_idx" ON "_rt_tools_v_tabs" USING btree ("image_id");
  CREATE INDEX "_rt_tools_v_hide_on_order_idx" ON "_rt_tools_v_hide_on" USING btree ("order");
  CREATE INDEX "_rt_tools_v_hide_on_parent_idx" ON "_rt_tools_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rt_tools_v_order_idx" ON "_rt_tools_v" USING btree ("_order");
  CREATE INDEX "_rt_tools_v_parent_id_idx" ON "_rt_tools_v" USING btree ("_parent_id");
  CREATE INDEX "_rt_tools_v_path_idx" ON "_rt_tools_v" USING btree ("_path");
  CREATE INDEX "_rt_cases_v_slides_stats_order_idx" ON "_rt_cases_v_slides_stats" USING btree ("_order");
  CREATE INDEX "_rt_cases_v_slides_stats_parent_id_idx" ON "_rt_cases_v_slides_stats" USING btree ("_parent_id");
  CREATE INDEX "_rt_cases_v_slides_order_idx" ON "_rt_cases_v_slides" USING btree ("_order");
  CREATE INDEX "_rt_cases_v_slides_parent_id_idx" ON "_rt_cases_v_slides" USING btree ("_parent_id");
  CREATE INDEX "_rt_cases_v_slides_image_idx" ON "_rt_cases_v_slides" USING btree ("image_id");
  CREATE INDEX "_rt_cases_v_hide_on_order_idx" ON "_rt_cases_v_hide_on" USING btree ("order");
  CREATE INDEX "_rt_cases_v_hide_on_parent_idx" ON "_rt_cases_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rt_cases_v_order_idx" ON "_rt_cases_v" USING btree ("_order");
  CREATE INDEX "_rt_cases_v_parent_id_idx" ON "_rt_cases_v" USING btree ("_parent_id");
  CREATE INDEX "_rt_cases_v_path_idx" ON "_rt_cases_v" USING btree ("_path");
  CREATE INDEX "_rt_cases_v_background_idx" ON "_rt_cases_v" USING btree ("background_id");
  CREATE INDEX "_rt_cards_v_cards_order_idx" ON "_rt_cards_v_cards" USING btree ("_order");
  CREATE INDEX "_rt_cards_v_cards_parent_id_idx" ON "_rt_cards_v_cards" USING btree ("_parent_id");
  CREATE INDEX "_rt_cards_v_cards_image_idx" ON "_rt_cards_v_cards" USING btree ("image_id");
  CREATE INDEX "_rt_cards_v_hide_on_order_idx" ON "_rt_cards_v_hide_on" USING btree ("order");
  CREATE INDEX "_rt_cards_v_hide_on_parent_idx" ON "_rt_cards_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rt_cards_v_order_idx" ON "_rt_cards_v" USING btree ("_order");
  CREATE INDEX "_rt_cards_v_parent_id_idx" ON "_rt_cards_v" USING btree ("_parent_id");
  CREATE INDEX "_rt_cards_v_path_idx" ON "_rt_cards_v" USING btree ("_path");
  CREATE INDEX "_rt_testi_v_photo_columns_order_idx" ON "_rt_testi_v_photo_columns" USING btree ("_order");
  CREATE INDEX "_rt_testi_v_photo_columns_parent_id_idx" ON "_rt_testi_v_photo_columns" USING btree ("_parent_id");
  CREATE INDEX "_rt_testi_v_testimonials_order_idx" ON "_rt_testi_v_testimonials" USING btree ("_order");
  CREATE INDEX "_rt_testi_v_testimonials_parent_id_idx" ON "_rt_testi_v_testimonials" USING btree ("_parent_id");
  CREATE INDEX "_rt_testi_v_testimonials_photo_idx" ON "_rt_testi_v_testimonials" USING btree ("photo_id");
  CREATE INDEX "_rt_testi_v_testimonials_video_poster_idx" ON "_rt_testi_v_testimonials" USING btree ("video_poster_id");
  CREATE INDEX "_rt_testi_v_reviews_order_idx" ON "_rt_testi_v_reviews" USING btree ("_order");
  CREATE INDEX "_rt_testi_v_reviews_parent_id_idx" ON "_rt_testi_v_reviews" USING btree ("_parent_id");
  CREATE INDEX "_rt_testi_v_reviews_logo_idx" ON "_rt_testi_v_reviews" USING btree ("logo_id");
  CREATE INDEX "_rt_testi_v_hide_on_order_idx" ON "_rt_testi_v_hide_on" USING btree ("order");
  CREATE INDEX "_rt_testi_v_hide_on_parent_idx" ON "_rt_testi_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rt_testi_v_order_idx" ON "_rt_testi_v" USING btree ("_order");
  CREATE INDEX "_rt_testi_v_parent_id_idx" ON "_rt_testi_v" USING btree ("_parent_id");
  CREATE INDEX "_rt_testi_v_path_idx" ON "_rt_testi_v" USING btree ("_path");
  CREATE INDEX "_rt_cta_v_hide_on_order_idx" ON "_rt_cta_v_hide_on" USING btree ("order");
  CREATE INDEX "_rt_cta_v_hide_on_parent_idx" ON "_rt_cta_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rt_cta_v_order_idx" ON "_rt_cta_v" USING btree ("_order");
  CREATE INDEX "_rt_cta_v_parent_id_idx" ON "_rt_cta_v" USING btree ("_parent_id");
  CREATE INDEX "_rt_cta_v_path_idx" ON "_rt_cta_v" USING btree ("_path");
  CREATE INDEX "_rt_cta_v_image_idx" ON "_rt_cta_v" USING btree ("image_id");
  CREATE INDEX "_rt_cta_v_background_idx" ON "_rt_cta_v" USING btree ("background_id");
  CREATE INDEX "_rt_videos_v_videos_order_idx" ON "_rt_videos_v_videos" USING btree ("_order");
  CREATE INDEX "_rt_videos_v_videos_parent_id_idx" ON "_rt_videos_v_videos" USING btree ("_parent_id");
  CREATE INDEX "_rt_videos_v_videos_poster_idx" ON "_rt_videos_v_videos" USING btree ("poster_id");
  CREATE INDEX "_rt_videos_v_hide_on_order_idx" ON "_rt_videos_v_hide_on" USING btree ("order");
  CREATE INDEX "_rt_videos_v_hide_on_parent_idx" ON "_rt_videos_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rt_videos_v_order_idx" ON "_rt_videos_v" USING btree ("_order");
  CREATE INDEX "_rt_videos_v_parent_id_idx" ON "_rt_videos_v" USING btree ("_parent_id");
  CREATE INDEX "_rt_videos_v_path_idx" ON "_rt_videos_v" USING btree ("_path");
  CREATE INDEX "_rt_ifeat_v_items_order_idx" ON "_rt_ifeat_v_items" USING btree ("_order");
  CREATE INDEX "_rt_ifeat_v_items_parent_id_idx" ON "_rt_ifeat_v_items" USING btree ("_parent_id");
  CREATE INDEX "_rt_ifeat_v_items_icon_idx" ON "_rt_ifeat_v_items" USING btree ("icon_id");
  CREATE INDEX "_rt_ifeat_v_hide_on_order_idx" ON "_rt_ifeat_v_hide_on" USING btree ("order");
  CREATE INDEX "_rt_ifeat_v_hide_on_parent_idx" ON "_rt_ifeat_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rt_ifeat_v_order_idx" ON "_rt_ifeat_v" USING btree ("_order");
  CREATE INDEX "_rt_ifeat_v_parent_id_idx" ON "_rt_ifeat_v" USING btree ("_parent_id");
  CREATE INDEX "_rt_ifeat_v_path_idx" ON "_rt_ifeat_v" USING btree ("_path");
  CREATE INDEX "_rt_timg_v_points_order_idx" ON "_rt_timg_v_points" USING btree ("_order");
  CREATE INDEX "_rt_timg_v_points_parent_id_idx" ON "_rt_timg_v_points" USING btree ("_parent_id");
  CREATE INDEX "_rt_timg_v_hide_on_order_idx" ON "_rt_timg_v_hide_on" USING btree ("order");
  CREATE INDEX "_rt_timg_v_hide_on_parent_idx" ON "_rt_timg_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rt_timg_v_order_idx" ON "_rt_timg_v" USING btree ("_order");
  CREATE INDEX "_rt_timg_v_parent_id_idx" ON "_rt_timg_v" USING btree ("_parent_id");
  CREATE INDEX "_rt_timg_v_path_idx" ON "_rt_timg_v" USING btree ("_path");
  CREATE INDEX "_rt_timg_v_image_idx" ON "_rt_timg_v" USING btree ("image_id");
  CREATE INDEX "_rt_gtab_v_rows_order_idx" ON "_rt_gtab_v_rows" USING btree ("_order");
  CREATE INDEX "_rt_gtab_v_rows_parent_id_idx" ON "_rt_gtab_v_rows" USING btree ("_parent_id");
  CREATE INDEX "_rt_gtab_v_hide_on_order_idx" ON "_rt_gtab_v_hide_on" USING btree ("order");
  CREATE INDEX "_rt_gtab_v_hide_on_parent_idx" ON "_rt_gtab_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rt_gtab_v_order_idx" ON "_rt_gtab_v" USING btree ("_order");
  CREATE INDEX "_rt_gtab_v_parent_id_idx" ON "_rt_gtab_v" USING btree ("_parent_id");
  CREATE INDEX "_rt_gtab_v_path_idx" ON "_rt_gtab_v" USING btree ("_path");
  CREATE INDEX "_rt_rqform_v_choices_order_idx" ON "_rt_rqform_v_choices" USING btree ("_order");
  CREATE INDEX "_rt_rqform_v_choices_parent_id_idx" ON "_rt_rqform_v_choices" USING btree ("_parent_id");
  CREATE INDEX "_rt_rqform_v_thanks_links_order_idx" ON "_rt_rqform_v_thanks_links" USING btree ("_order");
  CREATE INDEX "_rt_rqform_v_thanks_links_parent_id_idx" ON "_rt_rqform_v_thanks_links" USING btree ("_parent_id");
  CREATE INDEX "_rt_rqform_v_hide_on_order_idx" ON "_rt_rqform_v_hide_on" USING btree ("order");
  CREATE INDEX "_rt_rqform_v_hide_on_parent_idx" ON "_rt_rqform_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rt_rqform_v_order_idx" ON "_rt_rqform_v" USING btree ("_order");
  CREATE INDEX "_rt_rqform_v_parent_id_idx" ON "_rt_rqform_v" USING btree ("_parent_id");
  CREATE INDEX "_rt_rqform_v_path_idx" ON "_rt_rqform_v" USING btree ("_path");
  CREATE INDEX "_rt_rqform_v_image_idx" ON "_rt_rqform_v" USING btree ("image_id");
  CREATE INDEX "_rt_contact_v_hide_on_order_idx" ON "_rt_contact_v_hide_on" USING btree ("order");
  CREATE INDEX "_rt_contact_v_hide_on_parent_idx" ON "_rt_contact_v_hide_on" USING btree ("parent_id");
  CREATE INDEX "_rt_contact_v_order_idx" ON "_rt_contact_v" USING btree ("_order");
  CREATE INDEX "_rt_contact_v_parent_id_idx" ON "_rt_contact_v" USING btree ("_parent_id");
  CREATE INDEX "_rt_contact_v_path_idx" ON "_rt_contact_v" USING btree ("_path");
  CREATE INDEX "_rt_contact_v_image_idx" ON "_rt_contact_v" USING btree ("image_id");
  ALTER TABLE "reuse_templates_rels" ADD CONSTRAINT "reuse_templates_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v_rels" ADD CONSTRAINT "_reuse_templates_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "reuse_templates_rels_media_id_idx" ON "reuse_templates_rels" USING btree ("media_id");
  CREATE INDEX "_reuse_templates_v_rels_media_id_idx" ON "_reuse_templates_v_rels" USING btree ("media_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "rt_pban_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_pban" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_hero_slides" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_hero_stats" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_hero_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_hero" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_logos_logos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_logos_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_logos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_flip_tabs_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_flip_tabs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_flip_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_flip" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_stack_cards" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_stack_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_stack" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_tools_tabs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_tools_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_tools" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_cases_slides_stats" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_cases_slides" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_cases_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_cases" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_cards_cards" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_cards_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_cards" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_testi_photo_columns" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_testi_testimonials" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_testi_reviews" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_testi_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_testi" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_cta_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_cta" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_videos_videos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_videos_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_videos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_ifeat_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_ifeat_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_ifeat" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_timg_points" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_timg_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_timg" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_gtab_rows" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_gtab_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_gtab" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_rqform_choices" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_rqform_thanks_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_rqform_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_rqform" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_contact_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rt_contact" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_pban_v_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_pban_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_hero_v_slides" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_hero_v_stats" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_hero_v_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_hero_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_logos_v_logos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_logos_v_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_logos_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_flip_v_tabs_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_flip_v_tabs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_flip_v_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_flip_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_stack_v_cards" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_stack_v_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_stack_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_tools_v_tabs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_tools_v_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_tools_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_cases_v_slides_stats" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_cases_v_slides" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_cases_v_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_cases_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_cards_v_cards" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_cards_v_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_cards_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_testi_v_photo_columns" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_testi_v_testimonials" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_testi_v_reviews" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_testi_v_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_testi_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_cta_v_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_cta_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_videos_v_videos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_videos_v_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_videos_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_ifeat_v_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_ifeat_v_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_ifeat_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_timg_v_points" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_timg_v_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_timg_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_gtab_v_rows" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_gtab_v_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_gtab_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_rqform_v_choices" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_rqform_v_thanks_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_rqform_v_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_rqform_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_contact_v_hide_on" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_contact_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "rt_pban_hide_on" CASCADE;
  DROP TABLE "rt_pban" CASCADE;
  DROP TABLE "rt_hero_slides" CASCADE;
  DROP TABLE "rt_hero_stats" CASCADE;
  DROP TABLE "rt_hero_hide_on" CASCADE;
  DROP TABLE "rt_hero" CASCADE;
  DROP TABLE "rt_logos_logos" CASCADE;
  DROP TABLE "rt_logos_hide_on" CASCADE;
  DROP TABLE "rt_logos" CASCADE;
  DROP TABLE "rt_flip_tabs_items" CASCADE;
  DROP TABLE "rt_flip_tabs" CASCADE;
  DROP TABLE "rt_flip_hide_on" CASCADE;
  DROP TABLE "rt_flip" CASCADE;
  DROP TABLE "rt_stack_cards" CASCADE;
  DROP TABLE "rt_stack_hide_on" CASCADE;
  DROP TABLE "rt_stack" CASCADE;
  DROP TABLE "rt_tools_tabs" CASCADE;
  DROP TABLE "rt_tools_hide_on" CASCADE;
  DROP TABLE "rt_tools" CASCADE;
  DROP TABLE "rt_cases_slides_stats" CASCADE;
  DROP TABLE "rt_cases_slides" CASCADE;
  DROP TABLE "rt_cases_hide_on" CASCADE;
  DROP TABLE "rt_cases" CASCADE;
  DROP TABLE "rt_cards_cards" CASCADE;
  DROP TABLE "rt_cards_hide_on" CASCADE;
  DROP TABLE "rt_cards" CASCADE;
  DROP TABLE "rt_testi_photo_columns" CASCADE;
  DROP TABLE "rt_testi_testimonials" CASCADE;
  DROP TABLE "rt_testi_reviews" CASCADE;
  DROP TABLE "rt_testi_hide_on" CASCADE;
  DROP TABLE "rt_testi" CASCADE;
  DROP TABLE "rt_cta_hide_on" CASCADE;
  DROP TABLE "rt_cta" CASCADE;
  DROP TABLE "rt_videos_videos" CASCADE;
  DROP TABLE "rt_videos_hide_on" CASCADE;
  DROP TABLE "rt_videos" CASCADE;
  DROP TABLE "rt_ifeat_items" CASCADE;
  DROP TABLE "rt_ifeat_hide_on" CASCADE;
  DROP TABLE "rt_ifeat" CASCADE;
  DROP TABLE "rt_timg_points" CASCADE;
  DROP TABLE "rt_timg_hide_on" CASCADE;
  DROP TABLE "rt_timg" CASCADE;
  DROP TABLE "rt_gtab_rows" CASCADE;
  DROP TABLE "rt_gtab_hide_on" CASCADE;
  DROP TABLE "rt_gtab" CASCADE;
  DROP TABLE "rt_rqform_choices" CASCADE;
  DROP TABLE "rt_rqform_thanks_links" CASCADE;
  DROP TABLE "rt_rqform_hide_on" CASCADE;
  DROP TABLE "rt_rqform" CASCADE;
  DROP TABLE "rt_contact_hide_on" CASCADE;
  DROP TABLE "rt_contact" CASCADE;
  DROP TABLE "_rt_pban_v_hide_on" CASCADE;
  DROP TABLE "_rt_pban_v" CASCADE;
  DROP TABLE "_rt_hero_v_slides" CASCADE;
  DROP TABLE "_rt_hero_v_stats" CASCADE;
  DROP TABLE "_rt_hero_v_hide_on" CASCADE;
  DROP TABLE "_rt_hero_v" CASCADE;
  DROP TABLE "_rt_logos_v_logos" CASCADE;
  DROP TABLE "_rt_logos_v_hide_on" CASCADE;
  DROP TABLE "_rt_logos_v" CASCADE;
  DROP TABLE "_rt_flip_v_tabs_items" CASCADE;
  DROP TABLE "_rt_flip_v_tabs" CASCADE;
  DROP TABLE "_rt_flip_v_hide_on" CASCADE;
  DROP TABLE "_rt_flip_v" CASCADE;
  DROP TABLE "_rt_stack_v_cards" CASCADE;
  DROP TABLE "_rt_stack_v_hide_on" CASCADE;
  DROP TABLE "_rt_stack_v" CASCADE;
  DROP TABLE "_rt_tools_v_tabs" CASCADE;
  DROP TABLE "_rt_tools_v_hide_on" CASCADE;
  DROP TABLE "_rt_tools_v" CASCADE;
  DROP TABLE "_rt_cases_v_slides_stats" CASCADE;
  DROP TABLE "_rt_cases_v_slides" CASCADE;
  DROP TABLE "_rt_cases_v_hide_on" CASCADE;
  DROP TABLE "_rt_cases_v" CASCADE;
  DROP TABLE "_rt_cards_v_cards" CASCADE;
  DROP TABLE "_rt_cards_v_hide_on" CASCADE;
  DROP TABLE "_rt_cards_v" CASCADE;
  DROP TABLE "_rt_testi_v_photo_columns" CASCADE;
  DROP TABLE "_rt_testi_v_testimonials" CASCADE;
  DROP TABLE "_rt_testi_v_reviews" CASCADE;
  DROP TABLE "_rt_testi_v_hide_on" CASCADE;
  DROP TABLE "_rt_testi_v" CASCADE;
  DROP TABLE "_rt_cta_v_hide_on" CASCADE;
  DROP TABLE "_rt_cta_v" CASCADE;
  DROP TABLE "_rt_videos_v_videos" CASCADE;
  DROP TABLE "_rt_videos_v_hide_on" CASCADE;
  DROP TABLE "_rt_videos_v" CASCADE;
  DROP TABLE "_rt_ifeat_v_items" CASCADE;
  DROP TABLE "_rt_ifeat_v_hide_on" CASCADE;
  DROP TABLE "_rt_ifeat_v" CASCADE;
  DROP TABLE "_rt_timg_v_points" CASCADE;
  DROP TABLE "_rt_timg_v_hide_on" CASCADE;
  DROP TABLE "_rt_timg_v" CASCADE;
  DROP TABLE "_rt_gtab_v_rows" CASCADE;
  DROP TABLE "_rt_gtab_v_hide_on" CASCADE;
  DROP TABLE "_rt_gtab_v" CASCADE;
  DROP TABLE "_rt_rqform_v_choices" CASCADE;
  DROP TABLE "_rt_rqform_v_thanks_links" CASCADE;
  DROP TABLE "_rt_rqform_v_hide_on" CASCADE;
  DROP TABLE "_rt_rqform_v" CASCADE;
  DROP TABLE "_rt_contact_v_hide_on" CASCADE;
  DROP TABLE "_rt_contact_v" CASCADE;
  ALTER TABLE "reuse_templates_rels" DROP CONSTRAINT "reuse_templates_rels_media_fk";
  
  ALTER TABLE "_reuse_templates_v_rels" DROP CONSTRAINT "_reuse_templates_v_rels_media_fk";
  
  DROP INDEX "reuse_templates_rels_media_id_idx";
  DROP INDEX "_reuse_templates_v_rels_media_id_idx";
  ALTER TABLE "reuse_templates_rels" DROP COLUMN "media_id";
  ALTER TABLE "_reuse_templates_v_rels" DROP COLUMN "media_id";
  DROP TYPE "public"."enum_rt_pban_hide_on";
  DROP TYPE "public"."enum_rt_hero_slides_button_style";
  DROP TYPE "public"."enum_rt_hero_hide_on";
  DROP TYPE "public"."enum_rt_logos_hide_on";
  DROP TYPE "public"."enum_rt_flip_tabs_button_style";
  DROP TYPE "public"."enum_rt_flip_hide_on";
  DROP TYPE "public"."enum_rt_stack_hide_on";
  DROP TYPE "public"."enum_rt_stack_button_style";
  DROP TYPE "public"."enum_rt_tools_tabs_button_style";
  DROP TYPE "public"."enum_rt_tools_hide_on";
  DROP TYPE "public"."enum_rt_cases_slides_primary_button_style";
  DROP TYPE "public"."enum_rt_cases_slides_secondary_button_style";
  DROP TYPE "public"."enum_rt_cases_hide_on";
  DROP TYPE "public"."enum_rt_cards_hide_on";
  DROP TYPE "public"."enum_rt_cards_variant";
  DROP TYPE "public"."enum_rt_cards_button_style";
  DROP TYPE "public"."enum_rt_testi_hide_on";
  DROP TYPE "public"."enum_rt_testi_button_style";
  DROP TYPE "public"."enum_rt_cta_hide_on";
  DROP TYPE "public"."enum_rt_cta_button_style";
  DROP TYPE "public"."enum_rt_videos_hide_on";
  DROP TYPE "public"."enum_rt_videos_button_style";
  DROP TYPE "public"."enum_rt_ifeat_hide_on";
  DROP TYPE "public"."enum_rt_ifeat_layout";
  DROP TYPE "public"."enum_rt_timg_hide_on";
  DROP TYPE "public"."enum_rt_gtab_hide_on";
  DROP TYPE "public"."enum_rt_rqform_hide_on";
  DROP TYPE "public"."enum_rt_contact_hide_on";
  DROP TYPE "public"."enum__rt_pban_v_hide_on";
  DROP TYPE "public"."enum__rt_hero_v_slides_button_style";
  DROP TYPE "public"."enum__rt_hero_v_hide_on";
  DROP TYPE "public"."enum__rt_logos_v_hide_on";
  DROP TYPE "public"."enum__rt_flip_v_tabs_button_style";
  DROP TYPE "public"."enum__rt_flip_v_hide_on";
  DROP TYPE "public"."enum__rt_stack_v_hide_on";
  DROP TYPE "public"."enum__rt_stack_v_button_style";
  DROP TYPE "public"."enum__rt_tools_v_tabs_button_style";
  DROP TYPE "public"."enum__rt_tools_v_hide_on";
  DROP TYPE "public"."enum__rt_cases_v_slides_primary_button_style";
  DROP TYPE "public"."enum__rt_cases_v_slides_secondary_button_style";
  DROP TYPE "public"."enum__rt_cases_v_hide_on";
  DROP TYPE "public"."enum__rt_cards_v_hide_on";
  DROP TYPE "public"."enum__rt_cards_v_variant";
  DROP TYPE "public"."enum__rt_cards_v_button_style";
  DROP TYPE "public"."enum__rt_testi_v_hide_on";
  DROP TYPE "public"."enum__rt_testi_v_button_style";
  DROP TYPE "public"."enum__rt_cta_v_hide_on";
  DROP TYPE "public"."enum__rt_cta_v_button_style";
  DROP TYPE "public"."enum__rt_videos_v_hide_on";
  DROP TYPE "public"."enum__rt_videos_v_button_style";
  DROP TYPE "public"."enum__rt_ifeat_v_hide_on";
  DROP TYPE "public"."enum__rt_ifeat_v_layout";
  DROP TYPE "public"."enum__rt_timg_v_hide_on";
  DROP TYPE "public"."enum__rt_gtab_v_hide_on";
  DROP TYPE "public"."enum__rt_rqform_v_hide_on";
  DROP TYPE "public"."enum__rt_contact_v_hide_on";`)
}

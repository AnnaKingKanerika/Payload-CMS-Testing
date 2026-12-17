import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_popups_arriving_from_sources" AS ENUM('search', 'external', 'internal');
  CREATE TYPE "public"."enum_popups_hide_logged_in_roles" AS ENUM('administrator', 'editor', 'author', 'seo-team');
  CREATE TYPE "public"."enum_popups_devices_list" AS ENUM('desktop', 'tablet', 'mobile');
  CREATE TYPE "public"."enum_popups_browsers_list" AS ENUM('chrome', 'edge', 'firefox', 'safari', 'opera', 'other');
  CREATE TYPE "public"."enum_popups_on_scroll_direction" AS ENUM('down', 'up');
  CREATE TYPE "public"."enum_popups_hide_logged_in_who" AS ENUM('all', 'custom');
  CREATE TABLE "popups_arriving_from_sources" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_popups_arriving_from_sources",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "popups_hide_logged_in_roles" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_popups_hide_logged_in_roles",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "popups_devices_list" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_popups_devices_list",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "popups_browsers_list" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_popups_browsers_list",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "popups" ADD COLUMN "on_load_on" boolean DEFAULT false;
  ALTER TABLE "popups" ADD COLUMN "on_load_delay" numeric DEFAULT 8;
  ALTER TABLE "popups" ADD COLUMN "on_scroll_on" boolean DEFAULT false;
  ALTER TABLE "popups" ADD COLUMN "on_scroll_direction" "enum_popups_on_scroll_direction" DEFAULT 'down';
  ALTER TABLE "popups" ADD COLUMN "on_scroll_percent" numeric DEFAULT 50;
  ALTER TABLE "popups" ADD COLUMN "on_scroll_to_on" boolean DEFAULT false;
  ALTER TABLE "popups" ADD COLUMN "on_scroll_to_selector" varchar;
  ALTER TABLE "popups" ADD COLUMN "on_click_on" boolean DEFAULT false;
  ALTER TABLE "popups" ADD COLUMN "on_click_clicks" numeric DEFAULT 1;
  ALTER TABLE "popups" ADD COLUMN "on_inactivity_on" boolean DEFAULT false;
  ALTER TABLE "popups" ADD COLUMN "on_inactivity_seconds" numeric DEFAULT 30;
  ALTER TABLE "popups" ADD COLUMN "on_exit_on" boolean DEFAULT false;
  ALTER TABLE "popups" ADD COLUMN "on_adblock_on" boolean DEFAULT false;
  ALTER TABLE "popups" ADD COLUMN "include" varchar;
  ALTER TABLE "popups" ADD COLUMN "after_views_on" boolean DEFAULT false;
  ALTER TABLE "popups" ADD COLUMN "after_views_views" numeric DEFAULT 3;
  ALTER TABLE "popups" ADD COLUMN "after_sessions_on" boolean DEFAULT false;
  ALTER TABLE "popups" ADD COLUMN "after_sessions_sessions" numeric DEFAULT 2;
  ALTER TABLE "popups" ADD COLUMN "up_to_on" boolean DEFAULT false;
  ALTER TABLE "popups" ADD COLUMN "up_to_times" numeric DEFAULT 3;
  ALTER TABLE "popups" ADD COLUMN "from_url_on" boolean DEFAULT false;
  ALTER TABLE "popups" ADD COLUMN "from_url_urls" varchar;
  ALTER TABLE "popups" ADD COLUMN "arriving_from_on" boolean DEFAULT false;
  ALTER TABLE "popups" ADD COLUMN "hide_logged_in_on" boolean DEFAULT false;
  ALTER TABLE "popups" ADD COLUMN "hide_logged_in_who" "enum_popups_hide_logged_in_who" DEFAULT 'all';
  ALTER TABLE "popups" ADD COLUMN "devices_on" boolean DEFAULT false;
  ALTER TABLE "popups" ADD COLUMN "browsers_on" boolean DEFAULT false;
  ALTER TABLE "popups" ADD COLUMN "schedule_on" boolean DEFAULT false;
  ALTER TABLE "popups" ADD COLUMN "schedule_start" timestamp(3) with time zone;
  ALTER TABLE "popups" ADD COLUMN "schedule_end" timestamp(3) with time zone;
  ALTER TABLE "popups_arriving_from_sources" ADD CONSTRAINT "popups_arriving_from_sources_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."popups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "popups_hide_logged_in_roles" ADD CONSTRAINT "popups_hide_logged_in_roles_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."popups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "popups_devices_list" ADD CONSTRAINT "popups_devices_list_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."popups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "popups_browsers_list" ADD CONSTRAINT "popups_browsers_list_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."popups"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "popups_arriving_from_sources_order_idx" ON "popups_arriving_from_sources" USING btree ("order");
  CREATE INDEX "popups_arriving_from_sources_parent_idx" ON "popups_arriving_from_sources" USING btree ("parent_id");
  CREATE INDEX "popups_hide_logged_in_roles_order_idx" ON "popups_hide_logged_in_roles" USING btree ("order");
  CREATE INDEX "popups_hide_logged_in_roles_parent_idx" ON "popups_hide_logged_in_roles" USING btree ("parent_id");
  CREATE INDEX "popups_devices_list_order_idx" ON "popups_devices_list" USING btree ("order");
  CREATE INDEX "popups_devices_list_parent_idx" ON "popups_devices_list" USING btree ("parent_id");
  CREATE INDEX "popups_browsers_list_order_idx" ON "popups_browsers_list" USING btree ("order");
  CREATE INDEX "popups_browsers_list_parent_idx" ON "popups_browsers_list" USING btree ("parent_id");`)
  // The old "Opens by itself after (seconds)" becomes the On page load trigger.
  await db.execute(sql`UPDATE "popups" SET "on_load_on" = true, "on_load_delay" = "delay" WHERE "delay" IS NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "popups_arriving_from_sources" CASCADE;
  DROP TABLE "popups_hide_logged_in_roles" CASCADE;
  DROP TABLE "popups_devices_list" CASCADE;
  DROP TABLE "popups_browsers_list" CASCADE;
  ALTER TABLE "popups" DROP COLUMN "on_load_on";
  ALTER TABLE "popups" DROP COLUMN "on_load_delay";
  ALTER TABLE "popups" DROP COLUMN "on_scroll_on";
  ALTER TABLE "popups" DROP COLUMN "on_scroll_direction";
  ALTER TABLE "popups" DROP COLUMN "on_scroll_percent";
  ALTER TABLE "popups" DROP COLUMN "on_scroll_to_on";
  ALTER TABLE "popups" DROP COLUMN "on_scroll_to_selector";
  ALTER TABLE "popups" DROP COLUMN "on_click_on";
  ALTER TABLE "popups" DROP COLUMN "on_click_clicks";
  ALTER TABLE "popups" DROP COLUMN "on_inactivity_on";
  ALTER TABLE "popups" DROP COLUMN "on_inactivity_seconds";
  ALTER TABLE "popups" DROP COLUMN "on_exit_on";
  ALTER TABLE "popups" DROP COLUMN "on_adblock_on";
  ALTER TABLE "popups" DROP COLUMN "include";
  ALTER TABLE "popups" DROP COLUMN "after_views_on";
  ALTER TABLE "popups" DROP COLUMN "after_views_views";
  ALTER TABLE "popups" DROP COLUMN "after_sessions_on";
  ALTER TABLE "popups" DROP COLUMN "after_sessions_sessions";
  ALTER TABLE "popups" DROP COLUMN "up_to_on";
  ALTER TABLE "popups" DROP COLUMN "up_to_times";
  ALTER TABLE "popups" DROP COLUMN "from_url_on";
  ALTER TABLE "popups" DROP COLUMN "from_url_urls";
  ALTER TABLE "popups" DROP COLUMN "arriving_from_on";
  ALTER TABLE "popups" DROP COLUMN "hide_logged_in_on";
  ALTER TABLE "popups" DROP COLUMN "hide_logged_in_who";
  ALTER TABLE "popups" DROP COLUMN "devices_on";
  ALTER TABLE "popups" DROP COLUMN "browsers_on";
  ALTER TABLE "popups" DROP COLUMN "schedule_on";
  ALTER TABLE "popups" DROP COLUMN "schedule_start";
  ALTER TABLE "popups" DROP COLUMN "schedule_end";
  DROP TYPE "public"."enum_popups_arriving_from_sources";
  DROP TYPE "public"."enum_popups_hide_logged_in_roles";
  DROP TYPE "public"."enum_popups_devices_list";
  DROP TYPE "public"."enum_popups_browsers_list";
  DROP TYPE "public"."enum_popups_on_scroll_direction";
  DROP TYPE "public"."enum_popups_hide_logged_in_who";`)
}

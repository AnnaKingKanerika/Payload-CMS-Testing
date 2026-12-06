import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_youtube_feeds_layout" AS ENUM('grid', 'carousel', 'list', 'gallery');
  CREATE TYPE "public"."enum_youtube_feeds_sort" AS ENUM('playlist', 'newest');
  CREATE TYPE "public"."enum_youtube_feeds_play_mode" AS ENUM('popup', 'inline', 'youtube');
  CREATE TABLE "youtube_feeds" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"source" varchar NOT NULL,
  	"layout" "enum_youtube_feeds_layout" DEFAULT 'grid',
  	"columns" numeric DEFAULT 3,
  	"columns_tablet" numeric DEFAULT 2,
  	"columns_mobile" numeric DEFAULT 1,
  	"gap" numeric DEFAULT 20,
  	"radius" numeric DEFAULT 12,
  	"accent_color" varchar,
  	"per_page" numeric DEFAULT 6,
  	"max_videos" numeric DEFAULT 50,
  	"sort" "enum_youtube_feeds_sort" DEFAULT 'playlist',
  	"cache_hours" numeric DEFAULT 6,
  	"load_more" boolean DEFAULT true,
  	"load_more_text" varchar DEFAULT 'Load More',
  	"play_mode" "enum_youtube_feeds_play_mode" DEFAULT 'popup',
  	"show_title" boolean DEFAULT true,
  	"show_date" boolean DEFAULT true,
  	"show_description" boolean DEFAULT false,
  	"show_play_icon" boolean DEFAULT true,
  	"description_length" numeric DEFAULT 150,
  	"heading" varchar,
  	"show_channel" boolean DEFAULT false,
  	"subscribe_button" boolean DEFAULT true,
  	"subscribe_text" varchar DEFAULT 'Subscribe',
  	"channel_url" varchar,
  	"wp_feed_id" numeric,
  	"source_type" varchar,
  	"source_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "youtube_feeds_id" integer;
  CREATE UNIQUE INDEX "youtube_feeds_wp_feed_id_idx" ON "youtube_feeds" USING btree ("wp_feed_id");
  CREATE INDEX "youtube_feeds_updated_at_idx" ON "youtube_feeds" USING btree ("updated_at");
  CREATE INDEX "youtube_feeds_created_at_idx" ON "youtube_feeds" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_youtube_feeds_fk" FOREIGN KEY ("youtube_feeds_id") REFERENCES "public"."youtube_feeds"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_youtube_feeds_id_idx" ON "payload_locked_documents_rels" USING btree ("youtube_feeds_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "youtube_feeds" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "youtube_feeds" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_youtube_feeds_fk";
  
  DROP INDEX "payload_locked_documents_rels_youtube_feeds_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "youtube_feeds_id";
  DROP TYPE "public"."enum_youtube_feeds_layout";
  DROP TYPE "public"."enum_youtube_feeds_sort";
  DROP TYPE "public"."enum_youtube_feeds_play_mode";`)
}

import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_reuse_templates_listing_layout" ADD VALUE 'videos';
  ALTER TYPE "public"."enum__reuse_templates_v_version_listing_layout" ADD VALUE 'videos';
  CREATE TABLE "rt_vid_tabs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"feed_id" integer
  );
  
  CREATE TABLE "_rt_vid_tabs_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"feed_id" integer,
  	"_uuid" varchar
  );
  
  ALTER TABLE "reuse_templates" ADD COLUMN "listing_videos_feed_id" integer;
  ALTER TABLE "_reuse_templates_v" ADD COLUMN "version_listing_videos_feed_id" integer;
  ALTER TABLE "rt_vid_tabs" ADD CONSTRAINT "rt_vid_tabs_feed_id_youtube_feeds_id_fk" FOREIGN KEY ("feed_id") REFERENCES "public"."youtube_feeds"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rt_vid_tabs" ADD CONSTRAINT "rt_vid_tabs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reuse_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rt_vid_tabs_v" ADD CONSTRAINT "_rt_vid_tabs_v_feed_id_youtube_feeds_id_fk" FOREIGN KEY ("feed_id") REFERENCES "public"."youtube_feeds"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_rt_vid_tabs_v" ADD CONSTRAINT "_rt_vid_tabs_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reuse_templates_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "rt_vid_tabs_order_idx" ON "rt_vid_tabs" USING btree ("_order");
  CREATE INDEX "rt_vid_tabs_parent_id_idx" ON "rt_vid_tabs" USING btree ("_parent_id");
  CREATE INDEX "rt_vid_tabs_feed_idx" ON "rt_vid_tabs" USING btree ("feed_id");
  CREATE INDEX "_rt_vid_tabs_v_order_idx" ON "_rt_vid_tabs_v" USING btree ("_order");
  CREATE INDEX "_rt_vid_tabs_v_parent_id_idx" ON "_rt_vid_tabs_v" USING btree ("_parent_id");
  CREATE INDEX "_rt_vid_tabs_v_feed_idx" ON "_rt_vid_tabs_v" USING btree ("feed_id");
  ALTER TABLE "reuse_templates" ADD CONSTRAINT "reuse_templates_listing_videos_feed_id_youtube_feeds_id_fk" FOREIGN KEY ("listing_videos_feed_id") REFERENCES "public"."youtube_feeds"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reuse_templates_v" ADD CONSTRAINT "_reuse_templates_v_version_listing_videos_feed_id_youtube_feeds_id_fk" FOREIGN KEY ("version_listing_videos_feed_id") REFERENCES "public"."youtube_feeds"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "reuse_templates_listing_videos_listing_videos_feed_idx" ON "reuse_templates" USING btree ("listing_videos_feed_id");
  CREATE INDEX "_reuse_templates_v_version_listing_videos_version_listin_idx" ON "_reuse_templates_v" USING btree ("version_listing_videos_feed_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "rt_vid_tabs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_rt_vid_tabs_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "rt_vid_tabs" CASCADE;
  DROP TABLE "_rt_vid_tabs_v" CASCADE;
  ALTER TABLE "reuse_templates" DROP CONSTRAINT "reuse_templates_listing_videos_feed_id_youtube_feeds_id_fk";
  
  ALTER TABLE "_reuse_templates_v" DROP CONSTRAINT "_reuse_templates_v_version_listing_videos_feed_id_youtube_feeds_id_fk";
  
  ALTER TABLE "reuse_templates" ALTER COLUMN "listing_layout" SET DATA TYPE text;
  ALTER TABLE "reuse_templates" ALTER COLUMN "listing_layout" SET DEFAULT 'grid'::text;
  DROP TYPE "public"."enum_reuse_templates_listing_layout";
  CREATE TYPE "public"."enum_reuse_templates_listing_layout" AS ENUM('grid', 'events', 'glossary', 'sidebar');
  ALTER TABLE "reuse_templates" ALTER COLUMN "listing_layout" SET DEFAULT 'grid'::"public"."enum_reuse_templates_listing_layout";
  ALTER TABLE "reuse_templates" ALTER COLUMN "listing_layout" SET DATA TYPE "public"."enum_reuse_templates_listing_layout" USING "listing_layout"::"public"."enum_reuse_templates_listing_layout";
  ALTER TABLE "_reuse_templates_v" ALTER COLUMN "version_listing_layout" SET DATA TYPE text;
  ALTER TABLE "_reuse_templates_v" ALTER COLUMN "version_listing_layout" SET DEFAULT 'grid'::text;
  DROP TYPE "public"."enum__reuse_templates_v_version_listing_layout";
  CREATE TYPE "public"."enum__reuse_templates_v_version_listing_layout" AS ENUM('grid', 'events', 'glossary', 'sidebar');
  ALTER TABLE "_reuse_templates_v" ALTER COLUMN "version_listing_layout" SET DEFAULT 'grid'::"public"."enum__reuse_templates_v_version_listing_layout";
  ALTER TABLE "_reuse_templates_v" ALTER COLUMN "version_listing_layout" SET DATA TYPE "public"."enum__reuse_templates_v_version_listing_layout" USING "version_listing_layout"::"public"."enum__reuse_templates_v_version_listing_layout";
  DROP INDEX "reuse_templates_listing_videos_listing_videos_feed_idx";
  DROP INDEX "_reuse_templates_v_version_listing_videos_version_listin_idx";
  ALTER TABLE "reuse_templates" DROP COLUMN "listing_videos_feed_id";
  ALTER TABLE "_reuse_templates_v" DROP COLUMN "version_listing_videos_feed_id";`)
}

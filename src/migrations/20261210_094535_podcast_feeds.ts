import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "podcast_feeds" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"feed_url" varchar NOT NULL,
  	"columns" numeric DEFAULT 3,
  	"columns_tablet" numeric DEFAULT 2,
  	"columns_mobile" numeric DEFAULT 1,
  	"gap" numeric DEFAULT 24,
  	"radius" numeric DEFAULT 12,
  	"accent_color" varchar,
  	"per_page" numeric DEFAULT 9,
  	"load_more" boolean DEFAULT true,
  	"load_more_text" varchar DEFAULT 'Load More',
  	"show_date" boolean DEFAULT true,
  	"show_duration" boolean DEFAULT true,
  	"show_description" boolean DEFAULT true,
  	"description_length" numeric DEFAULT 140,
  	"heading" varchar,
  	"listen_url" varchar,
  	"listen_text" varchar DEFAULT 'Listen on Spotify',
  	"max_episodes" numeric DEFAULT 500,
  	"cache_hours" numeric DEFAULT 6,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "podcast_feeds_id" integer;
  CREATE INDEX "podcast_feeds_updated_at_idx" ON "podcast_feeds" USING btree ("updated_at");
  CREATE INDEX "podcast_feeds_created_at_idx" ON "podcast_feeds" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_podcast_feeds_fk" FOREIGN KEY ("podcast_feeds_id") REFERENCES "public"."podcast_feeds"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_podcast_feeds_id_idx" ON "payload_locked_documents_rels" USING btree ("podcast_feeds_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "podcast_feeds" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "podcast_feeds" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_podcast_feeds_fk";
  
  DROP INDEX "payload_locked_documents_rels_podcast_feeds_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "podcast_feeds_id";`)
}

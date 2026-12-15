import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_popups_frequency" AS ENUM('session', 'day', 'always');
  CREATE TABLE "popups_booking_stats" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "popups" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"active" boolean DEFAULT false,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar NOT NULL,
  	"booking_show" boolean DEFAULT true,
  	"booking_order" numeric DEFAULT 1,
  	"booking_photo_id" integer,
  	"webinar_subheading" varchar,
  	"delay" numeric,
  	"frequency" "enum_popups_frequency" DEFAULT 'session',
  	"selector" varchar,
  	"exclude" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "popups_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  ALTER TABLE "webinars" ADD COLUMN "popup_show" boolean DEFAULT false;
  ALTER TABLE "webinars" ADD COLUMN "popup_order" numeric DEFAULT 2;
  ALTER TABLE "webinars" ADD COLUMN "popup_heading" varchar;
  ALTER TABLE "webinars" ADD COLUMN "popup_banner_id" integer;
  ALTER TABLE "_webinars_v" ADD COLUMN "version_popup_show" boolean DEFAULT false;
  ALTER TABLE "_webinars_v" ADD COLUMN "version_popup_order" numeric DEFAULT 2;
  ALTER TABLE "_webinars_v" ADD COLUMN "version_popup_heading" varchar;
  ALTER TABLE "_webinars_v" ADD COLUMN "version_popup_banner_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "popups_id" integer;
  ALTER TABLE "popups_booking_stats" ADD CONSTRAINT "popups_booking_stats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."popups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "popups" ADD CONSTRAINT "popups_booking_photo_id_media_id_fk" FOREIGN KEY ("booking_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "popups_rels" ADD CONSTRAINT "popups_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."popups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "popups_rels" ADD CONSTRAINT "popups_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "popups_booking_stats_order_idx" ON "popups_booking_stats" USING btree ("_order");
  CREATE INDEX "popups_booking_stats_parent_id_idx" ON "popups_booking_stats" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "popups_slug_idx" ON "popups" USING btree ("slug");
  CREATE INDEX "popups_booking_booking_photo_idx" ON "popups" USING btree ("booking_photo_id");
  CREATE INDEX "popups_updated_at_idx" ON "popups" USING btree ("updated_at");
  CREATE INDEX "popups_created_at_idx" ON "popups" USING btree ("created_at");
  CREATE INDEX "popups_rels_order_idx" ON "popups_rels" USING btree ("order");
  CREATE INDEX "popups_rels_parent_idx" ON "popups_rels" USING btree ("parent_id");
  CREATE INDEX "popups_rels_path_idx" ON "popups_rels" USING btree ("path");
  CREATE INDEX "popups_rels_media_id_idx" ON "popups_rels" USING btree ("media_id");
  ALTER TABLE "webinars" ADD CONSTRAINT "webinars_popup_banner_id_media_id_fk" FOREIGN KEY ("popup_banner_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_webinars_v" ADD CONSTRAINT "_webinars_v_version_popup_banner_id_media_id_fk" FOREIGN KEY ("version_popup_banner_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_popups_fk" FOREIGN KEY ("popups_id") REFERENCES "public"."popups"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "webinars_popup_banner_idx" ON "webinars" USING btree ("popup_banner_id");
  CREATE INDEX "_webinars_v_version_version_popup_banner_idx" ON "_webinars_v" USING btree ("version_popup_banner_id");
  CREATE INDEX "payload_locked_documents_rels_popups_id_idx" ON "payload_locked_documents_rels" USING btree ("popups_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "popups_booking_stats" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "popups" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "popups_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "popups_booking_stats" CASCADE;
  DROP TABLE "popups" CASCADE;
  DROP TABLE "popups_rels" CASCADE;
  ALTER TABLE "webinars" DROP CONSTRAINT IF EXISTS "webinars_popup_banner_id_media_id_fk";
  
  ALTER TABLE "_webinars_v" DROP CONSTRAINT IF EXISTS "_webinars_v_version_popup_banner_id_media_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_popups_fk";
  
  DROP INDEX IF EXISTS "webinars_popup_banner_idx";
  DROP INDEX IF EXISTS "_webinars_v_version_version_popup_banner_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_popups_id_idx";
  ALTER TABLE "webinars" DROP COLUMN "popup_show";
  ALTER TABLE "webinars" DROP COLUMN "popup_order";
  ALTER TABLE "webinars" DROP COLUMN "popup_heading";
  ALTER TABLE "webinars" DROP COLUMN "popup_banner_id";
  ALTER TABLE "_webinars_v" DROP COLUMN "version_popup_show";
  ALTER TABLE "_webinars_v" DROP COLUMN "version_popup_order";
  ALTER TABLE "_webinars_v" DROP COLUMN "version_popup_heading";
  ALTER TABLE "_webinars_v" DROP COLUMN "version_popup_banner_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "popups_id";
  DROP TYPE "public"."enum_popups_frequency";`)
}

import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "webinars_more_dates" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"webinar_date" timestamp(3) with time zone,
  	"start_time" timestamp(3) with time zone,
  	"end_time" timestamp(3) with time zone,
  	"time_zone" varchar,
  	"webinar_video" varchar
  );
  
  CREATE TABLE "_webinars_v_version_more_dates" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"webinar_date" timestamp(3) with time zone,
  	"start_time" timestamp(3) with time zone,
  	"end_time" timestamp(3) with time zone,
  	"time_zone" varchar,
  	"webinar_video" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "webinars_more_dates" ADD CONSTRAINT "webinars_more_dates_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."webinars"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_webinars_v_version_more_dates" ADD CONSTRAINT "_webinars_v_version_more_dates_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_webinars_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "webinars_more_dates_order_idx" ON "webinars_more_dates" USING btree ("_order");
  CREATE INDEX "webinars_more_dates_parent_id_idx" ON "webinars_more_dates" USING btree ("_parent_id");
  CREATE INDEX "_webinars_v_version_more_dates_order_idx" ON "_webinars_v_version_more_dates" USING btree ("_order");
  CREATE INDEX "_webinars_v_version_more_dates_parent_id_idx" ON "_webinars_v_version_more_dates" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE IF EXISTS "webinars_more_dates" CASCADE;
  DROP TABLE IF EXISTS "_webinars_v_version_more_dates" CASCADE;`)
}

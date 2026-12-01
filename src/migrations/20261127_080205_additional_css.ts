import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "additional_css" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"css" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_additional_css_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_css" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE INDEX "_additional_css_v_created_at_idx" ON "_additional_css_v" USING btree ("created_at");
  CREATE INDEX "_additional_css_v_updated_at_idx" ON "_additional_css_v" USING btree ("updated_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "additional_css" CASCADE;
  DROP TABLE "_additional_css_v" CASCADE;`)
}

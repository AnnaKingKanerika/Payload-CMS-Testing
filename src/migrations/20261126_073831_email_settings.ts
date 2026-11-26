import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "email_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"notify_on_submission" boolean DEFAULT true,
  	"recipients" varchar,
  	"subject_prefix" varchar DEFAULT '[Kanerika website]',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  `)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "email_settings" CASCADE;`)
}

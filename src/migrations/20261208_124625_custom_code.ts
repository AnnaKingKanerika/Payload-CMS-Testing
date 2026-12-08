import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_custom_code_location" AS ENUM('head', 'body_start', 'body_end');
  CREATE TYPE "public"."enum_custom_code_show_on" AS ENUM('all', 'include', 'exclude');
  CREATE TYPE "public"."enum__custom_code_v_version_location" AS ENUM('head', 'body_start', 'body_end');
  CREATE TYPE "public"."enum__custom_code_v_version_show_on" AS ENUM('all', 'include', 'exclude');
  CREATE TABLE "custom_code" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"code" varchar NOT NULL,
  	"notes" varchar,
  	"active" boolean DEFAULT false,
  	"location" "enum_custom_code_location" DEFAULT 'body_end' NOT NULL,
  	"priority" numeric DEFAULT 1,
  	"show_on" "enum_custom_code_show_on" DEFAULT 'all' NOT NULL,
  	"paths" varchar,
  	"wp_id" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_custom_code_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar NOT NULL,
  	"version_code" varchar NOT NULL,
  	"version_notes" varchar,
  	"version_active" boolean DEFAULT false,
  	"version_location" "enum__custom_code_v_version_location" DEFAULT 'body_end' NOT NULL,
  	"version_priority" numeric DEFAULT 1,
  	"version_show_on" "enum__custom_code_v_version_show_on" DEFAULT 'all' NOT NULL,
  	"version_paths" varchar,
  	"version_wp_id" numeric,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "custom_code_id" integer;
  ALTER TABLE "_custom_code_v" ADD CONSTRAINT "_custom_code_v_parent_id_custom_code_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."custom_code"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "custom_code_wp_id_idx" ON "custom_code" USING btree ("wp_id");
  CREATE INDEX "custom_code_updated_at_idx" ON "custom_code" USING btree ("updated_at");
  CREATE INDEX "custom_code_created_at_idx" ON "custom_code" USING btree ("created_at");
  CREATE INDEX "_custom_code_v_parent_idx" ON "_custom_code_v" USING btree ("parent_id");
  CREATE INDEX "_custom_code_v_version_version_wp_id_idx" ON "_custom_code_v" USING btree ("version_wp_id");
  CREATE INDEX "_custom_code_v_version_version_updated_at_idx" ON "_custom_code_v" USING btree ("version_updated_at");
  CREATE INDEX "_custom_code_v_version_version_created_at_idx" ON "_custom_code_v" USING btree ("version_created_at");
  CREATE INDEX "_custom_code_v_created_at_idx" ON "_custom_code_v" USING btree ("created_at");
  CREATE INDEX "_custom_code_v_updated_at_idx" ON "_custom_code_v" USING btree ("updated_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_custom_code_fk" FOREIGN KEY ("custom_code_id") REFERENCES "public"."custom_code"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_custom_code_id_idx" ON "payload_locked_documents_rels" USING btree ("custom_code_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "custom_code" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_custom_code_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "custom_code" CASCADE;
  DROP TABLE "_custom_code_v" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_custom_code_fk";
  
  DROP INDEX "payload_locked_documents_rels_custom_code_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "custom_code_id";
  DROP TYPE "public"."enum_custom_code_location";
  DROP TYPE "public"."enum_custom_code_show_on";
  DROP TYPE "public"."enum__custom_code_v_version_location";
  DROP TYPE "public"."enum__custom_code_v_version_show_on";`)
}

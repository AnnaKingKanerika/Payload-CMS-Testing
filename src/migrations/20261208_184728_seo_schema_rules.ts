import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_seo_settings_schema_rules_content_types" AS ENUM('pages', 'posts', 'case-studies', 'webinars', 'checklists', 'data-sheets', 'pillar-pages', 'archive', 'author', 'home');
  CREATE TABLE "seo_settings_schema_rules_content_types" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_seo_settings_schema_rules_content_types",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "seo_settings_schema_rules" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"active" boolean DEFAULT true,
  	"include_paths" varchar,
  	"exclude_paths" varchar,
  	"code" varchar NOT NULL
  );
  
  ALTER TABLE "seo_settings_schema_rules_content_types" ADD CONSTRAINT "seo_settings_schema_rules_content_types_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."seo_settings_schema_rules"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "seo_settings_schema_rules" ADD CONSTRAINT "seo_settings_schema_rules_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."seo_settings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "seo_settings_schema_rules_content_types_order_idx" ON "seo_settings_schema_rules_content_types" USING btree ("order");
  CREATE INDEX "seo_settings_schema_rules_content_types_parent_idx" ON "seo_settings_schema_rules_content_types" USING btree ("parent_id");
  CREATE INDEX "seo_settings_schema_rules_order_idx" ON "seo_settings_schema_rules" USING btree ("_order");
  CREATE INDEX "seo_settings_schema_rules_parent_id_idx" ON "seo_settings_schema_rules" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "seo_settings_schema_rules_content_types" CASCADE;
  DROP TABLE "seo_settings_schema_rules" CASCADE;
  DROP TYPE "public"."enum_seo_settings_schema_rules_content_types";`)
}

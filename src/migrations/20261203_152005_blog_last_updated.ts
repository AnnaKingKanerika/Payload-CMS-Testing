import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "posts" ADD COLUMN "substantive_update_date" timestamp(3) with time zone;
  ALTER TABLE "_posts_v" ADD COLUMN "version_substantive_update_date" timestamp(3) with time zone;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "posts" DROP COLUMN "substantive_update_date";
  ALTER TABLE "_posts_v" DROP COLUMN "version_substantive_update_date";`)
}

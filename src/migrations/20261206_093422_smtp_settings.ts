import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_email_settings_smtp_security" AS ENUM('starttls', 'ssl', 'none');
  ALTER TABLE "email_settings" ADD COLUMN "smtp_host" varchar;
  ALTER TABLE "email_settings" ADD COLUMN "smtp_port" numeric DEFAULT 587;
  ALTER TABLE "email_settings" ADD COLUMN "smtp_security" "enum_email_settings_smtp_security" DEFAULT 'starttls';
  ALTER TABLE "email_settings" ADD COLUMN "smtp_username" varchar;
  ALTER TABLE "email_settings" ADD COLUMN "smtp_password_encrypted" varchar;
  ALTER TABLE "email_settings" ADD COLUMN "smtp_has_password" boolean DEFAULT false;
  ALTER TABLE "email_settings" ADD COLUMN "smtp_from_address" varchar;
  ALTER TABLE "email_settings" ADD COLUMN "smtp_from_name" varchar DEFAULT 'Kanerika';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "email_settings" DROP COLUMN "smtp_host";
  ALTER TABLE "email_settings" DROP COLUMN "smtp_port";
  ALTER TABLE "email_settings" DROP COLUMN "smtp_security";
  ALTER TABLE "email_settings" DROP COLUMN "smtp_username";
  ALTER TABLE "email_settings" DROP COLUMN "smtp_password_encrypted";
  ALTER TABLE "email_settings" DROP COLUMN "smtp_has_password";
  ALTER TABLE "email_settings" DROP COLUMN "smtp_from_address";
  ALTER TABLE "email_settings" DROP COLUMN "smtp_from_name";
  DROP TYPE "public"."enum_email_settings_smtp_security";`)
}

import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/*
 * Session D6, docs/css-visuals-analysis.md 3.4: the pictures are drawn in
 * code (field `visual`, migration 20261210_131136_visual_fields), so the
 * photo fields go: Services and Projects lose `cover` and `gallery` (the
 * gallery was their only *_rels table), the home page loses the photos of
 * the first screen, "Über uns" and "Karriere", and the Media collection is
 * dropped. The drawing becomes required (NOT NULL) where the field asks for
 * one: services, projects and the first screen.
 *
 * down brings the columns and tables back, empty: the photo rows and their
 * links are not restored. The files stay in Vercel Blob until removed there.
 */

/** For an entry still without a drawing; the same as in visual_fields. */
export const FALLBACK_VISUAL = 'werkbank'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  // A drawing for every entry before the columns become NOT NULL. Saved
  // entries got one in visual_fields; this covers a row emptied since then.
  await db.execute(sql`
   UPDATE "projects" SET "visual" = "services"."visual"::text::"enum_projects_visual"
   FROM "services"
   WHERE "projects"."visual" IS NULL AND "projects"."service_id" = "services"."id"
     AND "services"."visual" IS NOT NULL;`)
  await db.execute(sql`
   UPDATE "services" SET "visual" = ${FALLBACK_VISUAL}::"enum_services_visual" WHERE "visual" IS NULL;`)
  await db.execute(sql`
   UPDATE "projects" SET "visual" = ${FALLBACK_VISUAL}::"enum_projects_visual" WHERE "visual" IS NULL;`)
  await db.execute(sql`
   UPDATE "home_page" SET "hero_visual" = ${FALLBACK_VISUAL}::"enum_home_page_hero_visual" WHERE "hero_visual" IS NULL;`)

  // Edit locks and list settings of the admin panel that belong to Media.
  await db.execute(sql`
   DELETE FROM "payload_locked_documents" WHERE "id" IN (
     SELECT "parent_id" FROM "payload_locked_documents_rels" WHERE "media_id" IS NOT NULL
   );
  DELETE FROM "payload_preferences" WHERE "key" LIKE 'collection-media%';`)

  // DROP TABLE … CASCADE already removes the foreign keys to media, hence IF EXISTS.
  await db.execute(sql`
   ALTER TABLE "services_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "projects_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "media" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "media_locales" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "services_rels" CASCADE;
  DROP TABLE "projects_rels" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "media_locales" CASCADE;
  ALTER TABLE "services" DROP CONSTRAINT IF EXISTS "services_cover_id_media_id_fk";
  ALTER TABLE "projects" DROP CONSTRAINT IF EXISTS "projects_cover_id_media_id_fk";
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_media_fk";
  ALTER TABLE "home_page" DROP CONSTRAINT IF EXISTS "home_page_hero_image_id_media_id_fk";
  ALTER TABLE "home_page" DROP CONSTRAINT IF EXISTS "home_page_about_image_id_media_id_fk";
  ALTER TABLE "home_page" DROP CONSTRAINT IF EXISTS "home_page_careers_image_id_media_id_fk";
  DROP INDEX IF EXISTS "services_cover_idx";
  DROP INDEX IF EXISTS "projects_cover_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_media_id_idx";
  DROP INDEX IF EXISTS "home_page_hero_hero_image_idx";
  DROP INDEX IF EXISTS "home_page_about_about_image_idx";
  DROP INDEX IF EXISTS "home_page_careers_careers_image_idx";
  ALTER TABLE "services" ALTER COLUMN "visual" SET NOT NULL;
  ALTER TABLE "projects" ALTER COLUMN "visual" SET NOT NULL;
  ALTER TABLE "home_page" ALTER COLUMN "hero_visual" SET NOT NULL;
  ALTER TABLE "services" DROP COLUMN "cover_id";
  ALTER TABLE "projects" DROP COLUMN "cover_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "media_id";
  ALTER TABLE "home_page" DROP COLUMN "hero_image_id";
  ALTER TABLE "home_page" DROP COLUMN "about_image_id";
  ALTER TABLE "home_page" DROP COLUMN "careers_image_id";
  DROP TYPE "public"."enum_media_license";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_media_license" AS ENUM('unsplash', 'pexels', 'cc0', 'own');
  CREATE TABLE "services_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "projects_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"credit" varchar,
  	"source" varchar,
  	"license" "enum_media_license" NOT NULL,
  	"prefix" varchar DEFAULT '',
  	"_objectkey" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_w960_url" varchar,
  	"sizes_w960_width" numeric,
  	"sizes_w960_height" numeric,
  	"sizes_w960_mime_type" varchar,
  	"sizes_w960_filesize" numeric,
  	"sizes_w960_filename" varchar,
  	"sizes_w1600_url" varchar,
  	"sizes_w1600_width" numeric,
  	"sizes_w1600_height" numeric,
  	"sizes_w1600_mime_type" varchar,
  	"sizes_w1600_filesize" numeric,
  	"sizes_w1600_filename" varchar,
  	"sizes_w2400_url" varchar,
  	"sizes_w2400_width" numeric,
  	"sizes_w2400_height" numeric,
  	"sizes_w2400_mime_type" varchar,
  	"sizes_w2400_filesize" numeric,
  	"sizes_w2400_filename" varchar
  );
  
  CREATE TABLE "media_locales" (
  	"alt" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  ALTER TABLE "services" ALTER COLUMN "visual" DROP NOT NULL;
  ALTER TABLE "projects" ALTER COLUMN "visual" DROP NOT NULL;
  ALTER TABLE "home_page" ALTER COLUMN "hero_visual" DROP NOT NULL;
  ALTER TABLE "services" ADD COLUMN "cover_id" integer;
  ALTER TABLE "projects" ADD COLUMN "cover_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "media_id" integer;
  ALTER TABLE "home_page" ADD COLUMN "hero_image_id" integer;
  ALTER TABLE "home_page" ADD COLUMN "about_image_id" integer;
  ALTER TABLE "home_page" ADD COLUMN "careers_image_id" integer;
  ALTER TABLE "services_rels" ADD CONSTRAINT "services_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services_rels" ADD CONSTRAINT "services_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "projects_rels" ADD CONSTRAINT "projects_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "projects_rels" ADD CONSTRAINT "projects_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media_locales" ADD CONSTRAINT "media_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "services_rels_order_idx" ON "services_rels" USING btree ("order");
  CREATE INDEX "services_rels_parent_idx" ON "services_rels" USING btree ("parent_id");
  CREATE INDEX "services_rels_path_idx" ON "services_rels" USING btree ("path");
  CREATE INDEX "services_rels_media_id_idx" ON "services_rels" USING btree ("media_id");
  CREATE INDEX "projects_rels_order_idx" ON "projects_rels" USING btree ("order");
  CREATE INDEX "projects_rels_parent_idx" ON "projects_rels" USING btree ("parent_id");
  CREATE INDEX "projects_rels_path_idx" ON "projects_rels" USING btree ("path");
  CREATE INDEX "projects_rels_media_id_idx" ON "projects_rels" USING btree ("media_id");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_w960_sizes_w960_filename_idx" ON "media" USING btree ("sizes_w960_filename");
  CREATE INDEX "media_sizes_w1600_sizes_w1600_filename_idx" ON "media" USING btree ("sizes_w1600_filename");
  CREATE INDEX "media_sizes_w2400_sizes_w2400_filename_idx" ON "media" USING btree ("sizes_w2400_filename");
  CREATE UNIQUE INDEX "media_locales_locale_parent_id_unique" ON "media_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "media_locales_parent_id_idx" ON "media_locales" USING btree ("_parent_id");
  ALTER TABLE "services" ADD CONSTRAINT "services_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "projects" ADD CONSTRAINT "projects_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_page" ADD CONSTRAINT "home_page_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_page" ADD CONSTRAINT "home_page_about_image_id_media_id_fk" FOREIGN KEY ("about_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_page" ADD CONSTRAINT "home_page_careers_image_id_media_id_fk" FOREIGN KEY ("careers_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "services_cover_idx" ON "services" USING btree ("cover_id");
  CREATE INDEX "projects_cover_idx" ON "projects" USING btree ("cover_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "home_page_hero_hero_image_idx" ON "home_page" USING btree ("hero_image_id");
  CREATE INDEX "home_page_about_about_image_idx" ON "home_page" USING btree ("about_image_id");
  CREATE INDEX "home_page_careers_careers_image_idx" ON "home_page" USING btree ("careers_image_id");`)
}

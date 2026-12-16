import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/*
 * Session 69, docs/design-audit.md E2: four more motifs for the select field
 * `visual`, one for each project that showed a picture of something else.
 * Only the lists of values grow; no entry changes. On production Maxon picks
 * the new drawings in the admin panel (the seed never runs there).
 */

/** What an entry shows again when this migration is undone. */
export const BEFORE: Record<string, string> = {
  dachschraege: 'schrank',
  garderobe: 'schrank',
  badmoebel: 'schrank',
  buecherwand: 'ausbau',
}

const COLUMNS = [
  ['services', 'visual'],
  ['projects', 'visual'],
  ['home_page', 'hero_visual'],
  ['home_page', 'about_visual'],
  ['home_page', 'careers_visual'],
] as const

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_services_visual" ADD VALUE 'dachschraege';
  ALTER TYPE "public"."enum_services_visual" ADD VALUE 'garderobe';
  ALTER TYPE "public"."enum_services_visual" ADD VALUE 'badmoebel';
  ALTER TYPE "public"."enum_services_visual" ADD VALUE 'buecherwand';
  ALTER TYPE "public"."enum_projects_visual" ADD VALUE 'dachschraege';
  ALTER TYPE "public"."enum_projects_visual" ADD VALUE 'garderobe';
  ALTER TYPE "public"."enum_projects_visual" ADD VALUE 'badmoebel';
  ALTER TYPE "public"."enum_projects_visual" ADD VALUE 'buecherwand';
  ALTER TYPE "public"."enum_home_page_hero_visual" ADD VALUE 'dachschraege';
  ALTER TYPE "public"."enum_home_page_hero_visual" ADD VALUE 'garderobe';
  ALTER TYPE "public"."enum_home_page_hero_visual" ADD VALUE 'badmoebel';
  ALTER TYPE "public"."enum_home_page_hero_visual" ADD VALUE 'buecherwand';
  ALTER TYPE "public"."enum_home_page_about_visual" ADD VALUE 'dachschraege';
  ALTER TYPE "public"."enum_home_page_about_visual" ADD VALUE 'garderobe';
  ALTER TYPE "public"."enum_home_page_about_visual" ADD VALUE 'badmoebel';
  ALTER TYPE "public"."enum_home_page_about_visual" ADD VALUE 'buecherwand';
  ALTER TYPE "public"."enum_home_page_careers_visual" ADD VALUE 'dachschraege';
  ALTER TYPE "public"."enum_home_page_careers_visual" ADD VALUE 'garderobe';
  ALTER TYPE "public"."enum_home_page_careers_visual" ADD VALUE 'badmoebel';
  ALTER TYPE "public"."enum_home_page_careers_visual" ADD VALUE 'buecherwand';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // The smaller lists do not know the new motifs: entries that use one go
  // back to the drawing they had.
  for (const [table, column] of COLUMNS) {
    for (const [motif, before] of Object.entries(BEFORE)) {
      await db.execute(sql`
   UPDATE ${sql.identifier(table)} SET ${sql.identifier(column)} = ${before}::${sql.identifier(`enum_${table}_${column}`)}
   WHERE ${sql.identifier(column)}::text = ${motif};`)
    }
  }
  await db.execute(sql`
   ALTER TABLE "services" ALTER COLUMN "visual" SET DATA TYPE text;
  DROP TYPE "public"."enum_services_visual";
  CREATE TYPE "public"."enum_services_visual" AS ENUM('werkbank', 'kueche', 'schrank', 'tuer', 'ausbau');
  ALTER TABLE "services" ALTER COLUMN "visual" SET DATA TYPE "public"."enum_services_visual" USING "visual"::"public"."enum_services_visual";
  ALTER TABLE "projects" ALTER COLUMN "visual" SET DATA TYPE text;
  DROP TYPE "public"."enum_projects_visual";
  CREATE TYPE "public"."enum_projects_visual" AS ENUM('werkbank', 'kueche', 'schrank', 'tuer', 'ausbau');
  ALTER TABLE "projects" ALTER COLUMN "visual" SET DATA TYPE "public"."enum_projects_visual" USING "visual"::"public"."enum_projects_visual";
  ALTER TABLE "home_page" ALTER COLUMN "hero_visual" SET DATA TYPE text;
  DROP TYPE "public"."enum_home_page_hero_visual";
  CREATE TYPE "public"."enum_home_page_hero_visual" AS ENUM('werkbank', 'kueche', 'schrank', 'tuer', 'ausbau');
  ALTER TABLE "home_page" ALTER COLUMN "hero_visual" SET DATA TYPE "public"."enum_home_page_hero_visual" USING "hero_visual"::"public"."enum_home_page_hero_visual";
  ALTER TABLE "home_page" ALTER COLUMN "about_visual" SET DATA TYPE text;
  DROP TYPE "public"."enum_home_page_about_visual";
  CREATE TYPE "public"."enum_home_page_about_visual" AS ENUM('werkbank', 'kueche', 'schrank', 'tuer', 'ausbau');
  ALTER TABLE "home_page" ALTER COLUMN "about_visual" SET DATA TYPE "public"."enum_home_page_about_visual" USING "about_visual"::"public"."enum_home_page_about_visual";
  ALTER TABLE "home_page" ALTER COLUMN "careers_visual" SET DATA TYPE text;
  DROP TYPE "public"."enum_home_page_careers_visual";
  CREATE TYPE "public"."enum_home_page_careers_visual" AS ENUM('werkbank', 'kueche', 'schrank', 'tuer', 'ausbau');
  ALTER TABLE "home_page" ALTER COLUMN "careers_visual" SET DATA TYPE "public"."enum_home_page_careers_visual" USING "careers_visual"::"public"."enum_home_page_careers_visual";`)
}

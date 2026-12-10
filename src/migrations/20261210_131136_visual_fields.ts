import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/*
 * Session D2, docs/css-visuals-analysis.md 3.4: the drawn pictures
 * (CodeVisual) get a select field `visual` next to the photo fields, and the
 * photos become optional. Production gets only migrations, never the seed,
 * so this migration also gives every saved entry its first motif.
 *
 * The motifs are written out here, not imported from src/lib/visuals.ts or
 * the seed: a migration must keep doing what it did when it was written.
 * tests/unit/visual-field.test.ts checks that they match seed/data.ts.
 */

/** German service slug → motif. */
export const SERVICE_VISUALS: Record<string, string> = {
  kuechen: 'kueche',
  'schraenke-und-moebel': 'schrank',
  tueren: 'tuer',
  innenausbau: 'ausbau',
}

/** German project slug → motif. Projects get their own motifs later. */
export const PROJECT_VISUALS: Record<string, string> = {
  'wohnkueche-in-eiche': 'kueche',
  'einbauschrank-unter-der-dachschraege': 'schrank',
  'garderobe-mit-sitzbank': 'schrank',
  'innentueren-fuer-einen-altbau': 'tuer',
  'buecherwand-im-wohnzimmer': 'ausbau',
  'badmoebel-aus-massivholz': 'schrank',
}

/** Home page blocks. Workshop and careers get their own motifs later. */
export const HOME_VISUALS = {
  hero: 'werkbank',
  about: 'werkbank',
  careers: 'werkbank',
} as const

/** For a service added in the admin panel, not one of the seed. */
export const FALLBACK_VISUAL = 'werkbank'

const bySlug = (table: 'services' | 'projects', visuals: Record<string, string>) =>
  Object.entries(visuals).map(
    ([slug, motif]) => sql`
   UPDATE ${sql.identifier(table)} SET "visual" = ${motif}::${sql.identifier(`enum_${table}_visual`)}
   WHERE "visual" IS NULL AND "id" IN (
     SELECT "_parent_id" FROM ${sql.identifier(`${table}_locales`)}
     WHERE "_locale" = 'de' AND "slug" = ${slug}
   );`,
  )

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_services_visual" AS ENUM('werkbank', 'kueche', 'schrank', 'tuer', 'ausbau');
  CREATE TYPE "public"."enum_projects_visual" AS ENUM('werkbank', 'kueche', 'schrank', 'tuer', 'ausbau');
  CREATE TYPE "public"."enum_home_page_hero_visual" AS ENUM('werkbank', 'kueche', 'schrank', 'tuer', 'ausbau');
  CREATE TYPE "public"."enum_home_page_about_visual" AS ENUM('werkbank', 'kueche', 'schrank', 'tuer', 'ausbau');
  CREATE TYPE "public"."enum_home_page_careers_visual" AS ENUM('werkbank', 'kueche', 'schrank', 'tuer', 'ausbau');
  ALTER TABLE "services" ALTER COLUMN "cover_id" DROP NOT NULL;
  ALTER TABLE "projects" ALTER COLUMN "cover_id" DROP NOT NULL;
  ALTER TABLE "home_page" ALTER COLUMN "hero_image_id" DROP NOT NULL;
  ALTER TABLE "services" ADD COLUMN "visual" "enum_services_visual";
  ALTER TABLE "projects" ADD COLUMN "visual" "enum_projects_visual";
  ALTER TABLE "home_page" ADD COLUMN "hero_visual" "enum_home_page_hero_visual";
  ALTER TABLE "home_page" ADD COLUMN "about_visual" "enum_home_page_about_visual";
  ALTER TABLE "home_page" ADD COLUMN "careers_visual" "enum_home_page_careers_visual";`)

  // Services and projects of the seed, found by their German slug.
  for (const statement of [
    ...bySlug('services', SERVICE_VISUALS),
    ...bySlug('projects', PROJECT_VISUALS),
  ]) {
    await db.execute(statement)
  }

  // Entries added in the admin panel: a project takes its service's motif,
  // anything left the workbench. The field asks for a motif on the next save.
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
   UPDATE "home_page" SET
     "hero_visual" = ${HOME_VISUALS.hero}::"enum_home_page_hero_visual",
     "about_visual" = ${HOME_VISUALS.about}::"enum_home_page_about_visual",
     "careers_visual" = ${HOME_VISUALS.careers}::"enum_home_page_careers_visual";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // The photos were required before: going back needs one on every entry.
  await db.execute(sql`
   DO $$
   BEGIN
     IF EXISTS (SELECT 1 FROM "services" WHERE "cover_id" IS NULL)
       OR EXISTS (SELECT 1 FROM "projects" WHERE "cover_id" IS NULL)
       OR EXISTS (SELECT 1 FROM "home_page" WHERE "hero_image_id" IS NULL) THEN
       RAISE EXCEPTION 'visual_fields down: every service, project and the home page need a photo again (Titelbild, Erster Bildschirm › Foto) before this migration can be undone.';
     END IF;
   END $$;`)
  await db.execute(sql`
   ALTER TABLE "services" ALTER COLUMN "cover_id" SET NOT NULL;
  ALTER TABLE "projects" ALTER COLUMN "cover_id" SET NOT NULL;
  ALTER TABLE "home_page" ALTER COLUMN "hero_image_id" SET NOT NULL;
  ALTER TABLE "services" DROP COLUMN "visual";
  ALTER TABLE "projects" DROP COLUMN "visual";
  ALTER TABLE "home_page" DROP COLUMN "hero_visual";
  ALTER TABLE "home_page" DROP COLUMN "about_visual";
  ALTER TABLE "home_page" DROP COLUMN "careers_visual";
  DROP TYPE "public"."enum_services_visual";
  DROP TYPE "public"."enum_projects_visual";
  DROP TYPE "public"."enum_home_page_hero_visual";
  DROP TYPE "public"."enum_home_page_about_visual";
  DROP TYPE "public"."enum_home_page_careers_visual";`)
}

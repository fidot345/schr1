import { readdirSync, readFileSync } from "node:fs";
import type { Field, SelectField, ValidateOptions } from "payload";
import { describe, expect, it } from "vitest";
import { homePage, projects, services } from "../../seed/data";
import { Projects } from "../../src/collections/Projects";
import { Services } from "../../src/collections/Services";
import { VISUAL_MOTIF_LABELS } from "../../src/collections/shared/fields";
import { HomePage } from "../../src/globals/HomePage";
import { VISUAL_MOTIFS } from "../../src/lib/visuals";
import {
  FALLBACK_VISUAL,
  HOME_VISUALS,
  PROJECT_VISUALS,
  SERVICE_VISUALS,
} from "../../src/migrations/20261210_131136_visual_fields";
import { FALLBACK_VISUAL as REMOVE_PHOTOS_FALLBACK } from "../../src/migrations/20261210_164510_remove_photos";
import { BEFORE } from "../../src/migrations/20261216_141924_project_visuals";

/** The field at a dot path, through groups, rows and tabs. */
const findField = (fields: Field[], path: string): Field => {
  const [head, ...rest] = path.split(".");
  for (const field of fields) {
    if (field.type === "row" || field.type === "collapsible") {
      const inner = findOptional(field.fields, path);
      if (inner) return inner;
      continue;
    }
    if (field.type === "tabs") {
      for (const tab of field.tabs) {
        const inner = findOptional(tab.fields, path);
        if (inner) return inner;
      }
      continue;
    }
    if ("name" in field && field.name === head) {
      if (rest.length === 0) return field;
      if (field.type === "group" || field.type === "array") {
        return findField(field.fields, rest.join("."));
      }
    }
  }
  throw new Error(`no field ${path}`);
};

const findOptional = (fields: Field[], path: string): Field | undefined => {
  try {
    return findField(fields, path);
  } catch {
    return undefined;
  }
};

const asSelect = (field: Field): SelectField => {
  if (field.type !== "select") {
    throw new Error(`${"name" in field ? field.name : "field"} is no select`);
  }
  return field;
};

const validate = (field: SelectField, value: unknown): unknown => {
  if (!field.validate) {
    throw new Error("validate missing");
  }
  return field.validate(
    // The select of a single value: validate takes one string.
    value as never,
    {} as unknown as ValidateOptions<unknown, unknown, SelectField, never>,
  );
};

const REQUIRED = [
  ["services", Services.fields, "visual"],
  ["projects", Projects.fields, "visual"],
  ["home-page", HomePage.fields, "hero.visual"],
] as const;

const OPTIONAL = [
  ["home-page", HomePage.fields, "about.visual"],
  ["home-page", HomePage.fields, "careers.visual"],
] as const;

const ALL = [...REQUIRED, ...OPTIONAL];

type SnapshotColumn = { name: string; notNull: boolean };

/** The newest schema snapshot payload migrate:create wrote. */
const latestSnapshot = (): {
  enums: Record<string, { name: string; values: string[] }>;
  tables: Record<string, { columns: Record<string, SnapshotColumn> }>;
} => {
  const file = readdirSync("src/migrations")
    .filter((name) => name.endsWith(".json"))
    .sort()
    .at(-1);
  if (!file) {
    throw new Error("no migration snapshot");
  }
  return JSON.parse(readFileSync(`src/migrations/${file}`, "utf8"));
};

describe("visual field", () => {
  it.each(ALL)(
    "%s %s: a select of the motifs in src/lib/visuals.ts",
    (_, fields, path) => {
      const field = asSelect(findField(fields, path));
      expect(field.name).toBe("visual");
      expect(field.hasMany).not.toBe(true);
      // One photo for both languages.
      expect(field.localized).not.toBe(true);
      expect(
        field.options.map((option) =>
          typeof option === "string" ? option : option.value,
        ),
      ).toEqual([...VISUAL_MOTIFS]);
    },
  );

  it.each(ALL)("%s %s: labelled in German and English", (_, fields, path) => {
    const field = asSelect(findField(fields, path));
    // "Bild" / "Photo" since session 78: the key picks a photograph.
    expect(field.label).toEqual({ de: "Bild", en: "Photo" });
    const description = field.admin?.description as Record<string, string>;
    // It says what the field picks, and nothing of drawings.
    expect(description.de).toMatch(/Foto/);
    expect(description.en).toMatch(/photo/);
    expect(`${description.de} ${description.en}`).not.toMatch(
      /Zeichnung|drawing/i,
    );
    for (const option of field.options) {
      if (typeof option === "string") {
        throw new Error(`option ${option} without a label`);
      }
      expect(option.label).toEqual(
        VISUAL_MOTIF_LABELS[option.value as keyof typeof VISUAL_MOTIF_LABELS],
      );
    }
  });

  it("names every motif in German and English, and only those", () => {
    expect(Object.keys(VISUAL_MOTIF_LABELS)).toEqual([...VISUAL_MOTIFS]);
    for (const label of Object.values(VISUAL_MOTIF_LABELS)) {
      expect(label.de).toMatch(/\S/);
      expect(label.en).toMatch(/\S/);
    }
    const german = Object.values(VISUAL_MOTIF_LABELS).map((label) => label.de);
    expect(new Set(german).size).toBe(german.length);
  });

  it.each(REQUIRED)(
    "%s %s: needs a motif, required in the database too",
    (_, fields, path) => {
      const field = asSelect(findField(fields, path));
      // NOT NULL since remove_photos, which first filled the empty rows.
      expect(field.required).toBe(true);
      for (const motif of VISUAL_MOTIFS) {
        expect(validate(field, motif), motif).toBe(true);
      }
      for (const empty of [undefined, null, ""]) {
        expect(validate(field, empty), String(empty)).toBe(
          "Bitte ein Bild auswählen.",
        );
      }
      expect(validate(field, "hobel")).toBe("Dieses Bild gibt es nicht.");
    },
  );

  it.each(OPTIONAL)(
    "%s %s: may stay empty, but takes only a motif",
    (_, fields, path) => {
      const field = asSelect(findField(fields, path));
      expect(field.required).not.toBe(true);
      expect(validate(field, null)).toBe(true);
      expect(validate(field, undefined)).toBe(true);
      expect(validate(field, VISUAL_MOTIFS[0])).toBe(true);
      expect(validate(field, "hobel")).toBe("Dieses Bild gibt es nicht.");
    },
  );

  it("is the only picture: the photo fields are gone", () => {
    for (const [fields, path] of [
      [Services.fields, "cover"],
      [Services.fields, "gallery"],
      [Projects.fields, "cover"],
      [Projects.fields, "gallery"],
      [HomePage.fields, "hero.image"],
      [HomePage.fields, "about.image"],
      [HomePage.fields, "careers.image"],
    ] as const) {
      expect(findOptional(fields, path), path).toBeUndefined();
    }
  });

  it("has NOT NULL columns exactly where the field is required", () => {
    const { tables } = latestSnapshot();
    const column = (table: string, name: string) =>
      tables[`public.${table}`]?.columns[name]?.notNull;
    expect(column("services", "visual")).toBe(true);
    expect(column("projects", "visual")).toBe(true);
    expect(column("home_page", "hero_visual")).toBe(true);
    expect(column("home_page", "about_visual")).toBe(false);
    expect(column("home_page", "careers_visual")).toBe(false);
  });

  it("has no Media tables left in the schema", () => {
    const names = Object.keys(latestSnapshot().tables);
    expect(names.filter((name) => /media|_rels$/.test(name))).toEqual([
      "public.payload_locked_documents_rels",
      "public.payload_preferences_rels",
      "public.home_page_rels",
    ]);
  });

  it("has a migration for every motif: the newest schema snapshot lists them all", () => {
    const enums = Object.values(latestSnapshot().enums).filter((entry) =>
      entry.name.endsWith("_visual"),
    );
    expect(enums.map((entry) => entry.name).sort()).toEqual([
      "enum_home_page_about_visual",
      "enum_home_page_careers_visual",
      "enum_home_page_hero_visual",
      "enum_projects_visual",
      "enum_services_visual",
    ]);
    for (const entry of enums) {
      expect(entry.values, entry.name).toEqual([...VISUAL_MOTIFS]);
    }
  });
});

/** The order of the projects in the seed. */
const byOrder = (a: string, b: string): number =>
  projects.findIndex(({ visual }) => visual === a) -
  projects.findIndex(({ visual }) => visual === b);

describe("visual_fields migration", () => {
  const motifs: readonly string[] = VISUAL_MOTIFS;

  it("gives every service and project of the seed a motif, by German slug", () => {
    expect(Object.keys(SERVICE_VISUALS).sort()).toEqual(
      services.map((service) => service.text.de.slug).sort(),
    );
    expect(Object.keys(PROJECT_VISUALS).sort()).toEqual(
      projects.map((project) => project.text.de.slug).sort(),
    );
  });

  it("writes only motifs that exist", () => {
    for (const motif of [
      ...Object.values(SERVICE_VISUALS),
      ...Object.values(PROJECT_VISUALS),
      ...Object.values(HOME_VISUALS),
      FALLBACK_VISUAL,
      REMOVE_PHOTOS_FALLBACK,
    ]) {
      expect(motifs).toContain(motif);
    }
  });

  it("matches the motifs of the seed, but for the four projects with a drawing of their own since", () => {
    for (const service of services) {
      expect(SERVICE_VISUALS[service.text.de.slug]).toBe(service.visual);
    }
    for (const { visual, text } of projects) {
      // Undoing project_visuals gives a project the drawing it had.
      expect(PROJECT_VISUALS[text.de.slug]).toBe(BEFORE[visual] ?? visual);
    }
    expect(
      projects.filter(({ visual }) => visual in BEFORE).map((p) => p.visual),
    ).toEqual(Object.keys(BEFORE).sort(byOrder));
    expect(HOME_VISUALS).toEqual({
      hero: homePage.heroVisual,
      about: homePage.aboutVisual,
      careers: homePage.careersVisual,
    });
  });
});

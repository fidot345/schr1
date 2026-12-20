import type {
  ArrayField,
  FieldHook,
  GroupField,
  NumberField,
  SelectField,
  SelectFieldSingleValidation,
  TextField,
  TextFieldSingleValidation,
} from "payload";
import { SLUG_PATTERN, slugify } from "../../lib/slugify";
import { VISUAL_MOTIFS, type VisualMotif } from "../../lib/visuals";

const slugFromInputOrTitle: FieldHook = ({ value, siblingData }) => {
  if (typeof value === "string" && value.trim() !== "") {
    return slugify(value);
  }
  const title: unknown = siblingData?.title;
  if (typeof title === "string" && title.trim() !== "") {
    return slugify(title);
  }
  return value;
};

const validateSlug: TextFieldSingleValidation = (value) => {
  if (!value) {
    return "Bitte eine Adresse eintragen.";
  }
  return (
    SLUG_PATTERN.test(value) ||
    "Nur Kleinbuchstaben, Ziffern und Bindestriche, zum Beispiel „kuechen“."
  );
};

export const slugField = (): TextField => ({
  name: "slug",
  type: "text",
  label: "Adresse (Slug)",
  required: true,
  unique: true,
  localized: true,
  validate: validateSlug,
  hooks: {
    beforeValidate: [slugFromInputOrTitle],
  },
  admin: {
    position: "sidebar",
    description:
      "Letzter Teil der Seitenadresse, je Sprache eigen. Bleibt das Feld leer, entsteht er aus dem Titel.",
  },
});

export const orderField = (): NumberField => ({
  name: "order",
  type: "number",
  label: "Reihenfolge",
  min: 0,
  admin: {
    position: "sidebar",
    description: "Kleinere Zahl steht weiter vorn.",
  },
});

export const metaField = (): GroupField => ({
  name: "meta",
  type: "group",
  label: "Suchmaschinen",
  admin: {
    description:
      "Titel und Beschreibung für Google und Vorschauen in Messengern. Leer lassen, dann gilt der Titel der Seite.",
  },
  fields: [
    {
      name: "title",
      type: "text",
      label: "Titel",
      localized: true,
      maxLength: 70,
    },
    {
      name: "description",
      type: "textarea",
      label: "Beschreibung",
      localized: true,
      maxLength: 160,
    },
  ],
});

export const textListField = ({
  name,
  label,
  itemLabel,
  required = false,
}: {
  name: string;
  label: string;
  itemLabel: string;
  required?: boolean;
}): ArrayField => ({
  name,
  type: "array",
  label,
  localized: true,
  minRows: required ? 1 : undefined,
  required,
  labels: {
    singular: itemLabel,
    plural: label,
  },
  fields: [
    {
      name: "text",
      type: "text",
      label: itemLabel,
      required: true,
    },
  ],
});

/**
 * Names of the keys in the admin panel's select, in German and English:
 * what a service or a project is, so the key picks its photograph
 * (src/lib/photos.ts). Keyed by VisualMotif, so a new key in
 * src/lib/visuals.ts cannot miss its name here. The alt texts for
 * visitors live in messages (Photos.*).
 */
export const VISUAL_MOTIF_LABELS: Record<
  VisualMotif,
  { de: string; en: string }
> = {
  werkbank: { de: "Werkbank", en: "Workbench" },
  kueche: { de: "Küche", en: "Kitchen" },
  schrank: { de: "Einbauschrank", en: "Built-in wardrobe" },
  tuer: { de: "Holztür", en: "Wooden door" },
  ausbau: { de: "Raum mit Holzverkleidung", en: "Room with wood panelling" },
  dachschraege: {
    de: "Schrank unter der Dachschräge",
    en: "Wardrobe under the eaves",
  },
  garderobe: { de: "Garderobe mit Sitzbank", en: "Hallway unit with bench" },
  badmoebel: { de: "Waschtisch im Bad", en: "Bathroom vanity" },
  buecherwand: { de: "Bücherwand mit Tür", en: "Bookcase wall with door" },
};

const isVisualMotif = (value: unknown): value is VisualMotif =>
  typeof value === "string" &&
  (VISUAL_MOTIFS as readonly string[]).includes(value);

const validateVisual =
  (required: boolean): SelectFieldSingleValidation =>
  (value) => {
    if (value === null || value === undefined || value === "") {
      return required ? "Bitte ein Bild auswählen." : true;
    }
    return isVisualMotif(value) || "Dieses Bild gibt es nicht.";
  };

/**
 * The picture of a service or a project: a key that picks its photograph
 * from the site's register (src/lib/photos.ts, photoFor), one for both
 * languages, AGENTS.md rule 5. Until session 78 the key picked a drawing
 * in code; the keys and the column stayed (docs/upgrade-brief.md,
 * `<technology>`), only the label and the description changed, which are
 * no schema. There are no upload fields: the photos are files of the site.
 */
export const visualField = ({
  required = false,
  description,
}: {
  required?: boolean;
  /** What the field picks and where it shows, in German and English. */
  description: { de: string; en: string };
}): SelectField => ({
  name: "visual",
  type: "select",
  label: { de: "Bild", en: "Photo" },
  options: VISUAL_MOTIFS.map((motif) => ({
    value: motif,
    label: VISUAL_MOTIF_LABELS[motif],
  })),
  required,
  validate: validateVisual(required),
  admin: { description },
});

import type { CollectionConfig } from "payload";
import { revalidateSiteHooks } from "../hooks/revalidate-site";
import { publicRead } from "./shared/access";
import {
  coverField,
  galleryField,
  metaField,
  orderField,
  slugField,
  textListField,
  visualField,
} from "./shared/fields";

export const Services: CollectionConfig = {
  slug: "services",
  labels: {
    singular: "Leistung",
    plural: "Leistungen",
  },
  access: publicRead,
  hooks: revalidateSiteHooks,
  defaultSort: "order",
  admin: {
    group: "Inhalte",
    useAsTitle: "title",
    defaultColumns: ["title", "slug", "order", "updatedAt"],
  },
  fields: [
    {
      name: "title",
      type: "text",
      label: "Titel",
      required: true,
      localized: true,
    },
    slugField(),
    {
      name: "summary",
      type: "text",
      label: "Kurztext",
      required: true,
      localized: true,
      admin: {
        description: "Eine Zeile für die Karte auf der Startseite.",
      },
    },
    {
      name: "intro",
      type: "textarea",
      label: "Einleitung",
      required: true,
      localized: true,
    },
    textListField({
      name: "included",
      label: "Was dazugehört",
      itemLabel: "Punkt",
    }),
    textListField({
      name: "materials",
      label: "Materialien",
      itemLabel: "Material",
    }),
    {
      name: "duration",
      type: "text",
      label: "Dauer",
      localized: true,
      admin: {
        description: "Zum Beispiel „8–10 Wochen vom Aufmaß bis zur Montage“.",
      },
    },
    visualField({
      required: true,
      description: {
        de: "Erscheint auf den Karten der Leistung und oben auf ihrer Seite. Gilt für beide Sprachen.",
        en: "Appears on the service's cards and at the top of its page. Applies to both languages.",
      },
    }),
    coverField(),
    galleryField(),
    orderField(),
    metaField(),
  ],
};

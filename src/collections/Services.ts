import type { CollectionConfig } from "payload";
import { revalidateSiteHooks } from "../hooks/revalidate-site";
import { publicRead } from "./shared/access";
import {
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
        de: "Wählt das Foto der Leistung aus den Fotos der Website: Küche, Einbauschrank, Holztür und Raum mit Holzverkleidung haben je ein eigenes Foto, die übrigen zeigen das Foto der gleichnamigen Referenz (Werkbank: die Werkbank am Fenster). Es erscheint auf den Karten der Leistung und oben auf ihrer Seite. Zwei Leistungen sollten nicht dasselbe Bild haben. Gilt für beide Sprachen.",
        en: "Picks the service's photo from the site's photos: kitchen, built-in wardrobe, wooden door and room with wood panelling each have a photo of their own, the others show the photo of the project with the same name (workbench: the workbench at the window). It appears on the service's cards and at the top of its page. Two services should not share a photo. Applies to both languages.",
      },
    }),
    orderField(),
    metaField(),
  ],
};

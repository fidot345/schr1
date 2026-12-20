import type { CollectionConfig } from "payload";
import { revalidateSiteHooks } from "../hooks/revalidate-site";
import { publicRead } from "./shared/access";
import { metaField, orderField, slugField, visualField } from "./shared/fields";

export const Projects: CollectionConfig = {
  slug: "projects",
  labels: {
    singular: "Referenz",
    plural: "Referenzen",
  },
  access: publicRead,
  hooks: revalidateSiteHooks,
  defaultSort: "order",
  admin: {
    group: "Inhalte",
    useAsTitle: "title",
    defaultColumns: ["title", "service", "year", "order", "updatedAt"],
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
      name: "service",
      type: "relationship",
      label: "Leistung",
      relationTo: "services",
      required: true,
      admin: {
        position: "sidebar",
      },
    },
    {
      type: "row",
      fields: [
        {
          name: "objectType",
          type: "text",
          label: "Objekt",
          required: true,
          localized: true,
          admin: {
            description: "Zum Beispiel „Einfamilienhaus“, ohne Adresse.",
          },
        },
        {
          name: "year",
          type: "number",
          label: "Jahr",
          required: true,
          min: 1989,
          max: 2100,
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "duration",
          type: "text",
          label: "Dauer",
          required: true,
          localized: true,
          admin: {
            description: "Zum Beispiel „9 Wochen“.",
          },
        },
        {
          name: "material",
          type: "text",
          label: "Material",
          required: true,
          localized: true,
        },
      ],
    },
    {
      name: "challenge",
      type: "textarea",
      label: "Die Aufgabe",
      required: true,
      localized: true,
    },
    {
      name: "solution",
      type: "textarea",
      label: "Unsere Lösung",
      required: true,
      localized: true,
    },
    visualField({
      required: true,
      description: {
        de: "Wählt das Foto der Referenz aus den Fotos der Website: Küche, Dachschräge, Garderobe, Holztür, Bücherwand und Waschtisch haben je ein eigenes Foto, die übrigen zeigen das Foto der gleichnamigen Leistung (Werkbank: die Werkbank am Fenster). Es erscheint auf den Karten der Referenz, oben auf ihrer Seite und, aus der Nähe, in den Details. Zwei Referenzen sollten nicht dasselbe Bild haben. Gilt für beide Sprachen.",
        en: "Picks the project's photo from the site's photos: kitchen, eaves, hallway unit, wooden door, bookcase wall and vanity each have a photo of their own, the others show the photo of the service with the same name (workbench: the workbench at the window). It appears on the project's cards, at the top of its page and, close up, in its details. Two projects should not share a photo. Applies to both languages.",
      },
    }),
    orderField(),
    metaField(),
  ],
};

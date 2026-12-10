import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getProject,
  getProjects,
  getService,
  getServices,
} from "@/lib/content";

/*
 * The reads of services and projects against a Payload that is a plain
 * list of documents. Like Payload's select, `find` and `findByID` return
 * only the fields asked for, so a field the read forgets is missing here
 * too. Session D3: every card, service and project carries the motif of
 * its picture drawn in code (`visual`); a service no longer reads its
 * gallery, and since session D4 neither does a project.
 */

type Doc = Record<string, unknown>;
type Query = {
  collection: string;
  id?: number;
  locale: "de" | "en";
  select: Record<string, true>;
  where?: { service?: { equals: number } };
};

const cover = (name: string) => ({
  id: name.length,
  url: `/api/media/file/${name}.jpg`,
  width: 2400,
  height: 1600,
  alt: `Foto ${name}`,
  focalX: 50,
  focalY: 50,
});

const SERVICES: Doc[] = [
  {
    id: 1,
    title: "Küchen",
    slug: "kuechen",
    summary: "Küchen nach Maß.",
    intro: "Erster Absatz.",
    included: [{ id: "a", text: "Aufmaß" }],
    materials: [],
    duration: "8–10 Wochen",
    cover: cover("service-kueche"),
    gallery: [cover("projekt-wohnkueche")],
    visual: "kueche",
    meta: {},
  },
  {
    // Saved before the field existed: no motif yet.
    id: 2,
    title: "Türen",
    slug: "tueren",
    summary: "Innentüren.",
    intro: "Text.",
    cover: null,
    gallery: [],
    visual: null,
    meta: {},
  },
];

const PROJECTS: Doc[] = [
  {
    id: 7,
    title: "Wohnküche in Eiche",
    slug: "wohnkueche-in-eiche",
    service: 1,
    objectType: "Einfamilienhaus",
    year: 2025,
    duration: "9 Wochen",
    material: "Eiche",
    challenge: "Aufgabe.",
    solution: "Lösung.",
    cover: cover("projekt-wohnkueche"),
    gallery: [cover("projekt-wohnkueche-detail")],
    visual: "kueche",
    meta: {},
  },
  {
    id: 8,
    title: "Innentüren für einen Altbau",
    slug: "innentueren-fuer-einen-altbau",
    service: 2,
    objectType: "Altbau",
    year: 2024,
    duration: "8 Wochen",
    material: "Eiche",
    challenge: "Aufgabe.",
    solution: "Lösung.",
    cover: cover("projekt-altbau-tueren"),
    gallery: [],
    visual: "tuer",
    meta: {},
  },
];

const selected = (doc: Doc, select: Record<string, true>): Doc => ({
  id: doc.id,
  ...Object.fromEntries(Object.keys(select).map((key) => [key, doc[key]])),
});

const queries = vi.hoisted(() => [] as unknown[]);

vi.mock("@/lib/payload", () => ({
  readOptions: (locale: string) => ({
    locale,
    fallbackLocale: "de",
    overrideAccess: false,
  }),
  payloadClient: async () => ({
    find: async (query: Query) => {
      queries.push(query);
      const docs = query.collection === "services" ? SERVICES : PROJECTS;
      const service = query.where?.service?.equals;
      return {
        docs: docs
          .filter((doc) => service === undefined || doc.service === service)
          .map((doc) => selected(doc, query.select)),
      };
    },
    findByID: async (query: Query) => {
      queries.push(query);
      const docs = query.collection === "services" ? SERVICES : PROJECTS;
      const doc = docs.find(({ id }) => id === query.id);
      return doc ? selected(doc, query.select) : null;
    },
  }),
}));

beforeEach(() => {
  queries.length = 0;
});

describe("getServices", () => {
  it("gives every card its photo and the motif of its picture", async () => {
    const services = await getServices("de");

    expect(services.map(({ slug, visual }) => [slug, visual])).toEqual([
      ["kuechen", "kueche"],
      ["tueren", null],
    ]);
    expect(services[0]?.photo?.alt).toBe("Foto service-kueche");
    expect(services[1]?.photo).toBeNull();
  });
});

describe("getService", () => {
  it("has the motif of the service and of its projects' cards", async () => {
    const service = await getService("de", "kuechen");

    expect(service?.visual).toBe("kueche");
    expect(service?.projects.map(({ slug, visual }) => [slug, visual])).toEqual(
      [["wohnkueche-in-eiche", "kueche"]],
    );
  });

  it('no longer reads the gallery: the page has no "Bilder" section', async () => {
    const service = await getService("de", "kuechen");

    expect(service).not.toHaveProperty("gallery");
    const read = queries.find(
      (query) =>
        (query as Query).collection === "services" && (query as Query).id === 1,
    ) as Query;
    expect(read.select).toMatchObject({ cover: true, visual: true });
    expect(read.select).not.toHaveProperty("gallery");
  });

  it("is null for a service saved without a motif", async () => {
    expect((await getService("de", "tueren"))?.visual).toBeNull();
  });
});

describe("getProjects", () => {
  it("gives every card the motif of its picture next to its service", async () => {
    const projects = await getProjects("de");

    expect(
      projects.map(({ slug, serviceId, visual }) => [slug, serviceId, visual]),
    ).toEqual([
      ["wohnkueche-in-eiche", 1, "kueche"],
      ["innentueren-fuer-einen-altbau", 2, "tuer"],
    ]);
  });
});

describe("getProject", () => {
  it("has the project's motif and those of its neighbours", async () => {
    const project = await getProject("de", "wohnkueche-in-eiche");

    expect(project?.visual).toBe("kueche");
    expect(project?.previous).toBeNull();
    expect(project?.next).toMatchObject({
      slug: "innentueren-fuer-einen-altbau",
      visual: "tuer",
    });
  });

  it("no longer reads the gallery: the page has no photo section", async () => {
    const project = await getProject("de", "wohnkueche-in-eiche");

    expect(project).not.toHaveProperty("gallery");
    const read = queries.find(
      (query) =>
        (query as Query).collection === "projects" && (query as Query).id === 7,
    ) as Query;
    expect(read.select).toMatchObject({ cover: true, visual: true });
    expect(read.select).not.toHaveProperty("gallery");
  });
});

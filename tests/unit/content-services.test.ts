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
 * too. Every card, service and project carries the motif of its picture
 * drawn in code (`visual`); since session D6 there are no photo fields.
 */

type Doc = Record<string, unknown>;
type Query = {
  collection: string;
  id?: number;
  locale: "de" | "en";
  select: Record<string, true>;
  where?: { service?: { equals: number } };
};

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
    visual: "kueche",
    meta: {},
  },
  {
    // A motif this code no longer draws.
    id: 2,
    title: "Türen",
    slug: "tueren",
    summary: "Innentüren.",
    intro: "Text.",
    visual: "sofa",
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
  it("gives every card the motif of its picture, and no photo", async () => {
    const services = await getServices("de");

    expect(services.map(({ slug, visual }) => [slug, visual])).toEqual([
      ["kuechen", "kueche"],
      ["tueren", null],
    ]);
    expect(services[0]).not.toHaveProperty("photo");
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

  it("reads the drawing and no photo field", async () => {
    const service = await getService("de", "kuechen");

    expect(service).not.toHaveProperty("photo");
    const read = queries.find(
      (query) =>
        (query as Query).collection === "services" && (query as Query).id === 1,
    ) as Query;
    expect(read.select).toMatchObject({ visual: true });
    expect(read.select).not.toHaveProperty("cover");
    expect(read.select).not.toHaveProperty("gallery");
  });

  it("is null for a motif this code does not draw", async () => {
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
    // Two projects: the other one stands there once, as the next.
    expect(project?.previous).toBeNull();
    expect(project?.next).toMatchObject({
      slug: "innentueren-fuer-einen-altbau",
      visual: "tuer",
    });
    expect(
      (await getProject("de", "innentueren-fuer-einen-altbau"))?.next,
    ).toMatchObject({ slug: "wohnkueche-in-eiche" });
  });

  it("closes the circle: the last project is before the first one", async () => {
    PROJECTS.push({ ...PROJECTS[1], id: 9, slug: "badmoebel" });
    try {
      const first = await getProject("de", "wohnkueche-in-eiche");
      const last = await getProject("de", "badmoebel");

      expect(first?.previous?.slug).toBe("badmoebel");
      expect(first?.next?.slug).toBe("innentueren-fuer-einen-altbau");
      expect(last?.previous?.slug).toBe("innentueren-fuer-einen-altbau");
      expect(last?.next?.slug).toBe("wohnkueche-in-eiche");
    } finally {
      PROJECTS.pop();
    }
  });

  it("has no neighbour when it is the only project", async () => {
    const other = PROJECTS.pop();
    try {
      const project = await getProject("de", "wohnkueche-in-eiche");

      expect(project?.previous).toBeNull();
      expect(project?.next).toBeNull();
    } finally {
      if (other) PROJECTS.push(other);
    }
  });

  it("reads the drawing and no photo field", async () => {
    const project = await getProject("de", "wohnkueche-in-eiche");

    expect(project).not.toHaveProperty("photo");
    const read = queries.find(
      (query) =>
        (query as Query).collection === "projects" && (query as Query).id === 7,
    ) as Query;
    expect(read.select).toMatchObject({ visual: true });
    expect(read.select).not.toHaveProperty("cover");
    expect(read.select).not.toHaveProperty("gallery");
  });
});

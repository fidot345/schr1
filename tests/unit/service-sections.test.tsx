import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { Process } from "@/components/home/Process";
import { ServiceIntro } from "@/components/services/ServiceIntro";
import { ServiceList } from "@/components/services/ServiceList";
import { ServiceOverview } from "@/components/services/ServiceOverview";
import { ServiceProjects } from "@/components/services/ServiceProjects";
import type { ServiceCard } from "@/lib/content";
import de from "../../messages/de.json";
import en from "../../messages/en.json";
import {
  altsOf,
  classesOf,
  foreignImagesOf,
  headingOf,
  photosOf,
  render,
  tagWithId,
} from "./support/render";

/* next-intl's Link needs a Next.js request: here it is a plain <a>. */
/* The masters are imported as files, which only the Next.js build reads. */
vi.mock("@/lib/photo-files", () => ({
  photoFile: (photo: { file: string; width: number; height: number }) => ({
    src: `/_next/static/media/${photo.file}`,
    width: photo.width,
    height: photo.height,
  }),
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    className,
    children,
  }: {
    href:
      | string
      | {
          pathname: string;
          params?: Record<string, string>;
          query?: Record<string, string>;
        };
    className?: string;
    children: ReactNode;
  }) => (
    <a
      href={
        typeof href === "string"
          ? href
          : href.pathname.replace(
              /\[(\w+)\]/g,
              (_, key: string) => href.params?.[key] ?? "",
            ) + (href.query ? `?${new URLSearchParams(href.query)}` : "")
      }
      className={className}
    >
      {children}
    </a>
  ),
}));

const services: ServiceCard[] = [
  {
    id: 1,
    title: "Küchen",
    slug: "kuechen",
    summary: "Küchen nach Maß.",
    visual: "kueche",
  },
  {
    id: 2,
    title: "Türen",
    slug: "tueren",
    summary: "Innentüren aus Holz.",
    visual: null,
  },
];

const count = (html: string, pattern: RegExp): number =>
  html.match(pattern)?.length ?? 0;

describe("ServiceList", () => {
  const html = render(<ServiceList services={services} />);

  it("is named by the page's only h1", () => {
    expect(count(html, /<h1[ >]/g)).toBe(1);
    expect(tagWithId(html, "leistungen-titel")).toMatch(/^<h1 /);
    expect(html).toContain('aria-labelledby="leistungen-titel"');
    expect(headingOf(html, "leistungen-titel")).toBe("Leistungen");
  });

  it("links every card to its service page, with an h2 title", () => {
    expect(html).toContain('href="/leistungen/kuechen"');
    expect(html).toContain('href="/leistungen/tueren"');
    expect(count(html, /<h2[ >]/g)).toBe(2);
    expect(html).toContain("Innentüren aus Holz.");
  });

  it("shows each service's photo, saying what it shows, and no drawing", () => {
    // Session 77: photos instead of drawings (docs/photos.md). A service
    // without a key has no photo.
    expect(foreignImagesOf(html)).toEqual([]);
    expect(photosOf(html)).toEqual([4]);
    expect(altsOf(html)).toEqual([de.Photos["04"]]);
    expect(html).toMatch(/data-photo="4" class="photo aspect-4\/5"/);
    // No photo above the cards: the first card's is fetched first (rule 5).
    expect(html).toContain('fetchPriority="high"');
    expect(count(html, /<li data-motion="open"/g)).toBe(2);
  });

  it("is in English on /en", () => {
    const english = render(<ServiceList services={services} />, "en");
    expect(headingOf(english, "leistungen-titel")).toBe("Services");
    expect(altsOf(english)).toEqual([en.Photos["04"]]);
  });
});

describe("ServiceIntro", () => {
  const html = render(
    <ServiceIntro
      title="Küchen"
      intro={["Erster Absatz.", "Zweiter Absatz."]}
      visual="kueche"
      requestType={null}
      slug="kuechen"
    />,
  );

  it("has the h1, every paragraph and the request button", () => {
    expect(tagWithId(html, "leistung-titel")).toMatch(/^<h1 /);
    expect(html).toContain('aria-labelledby="leistung-titel"');
    expect(html).toContain("Erster Absatz.");
    expect(html).toContain("Zweiter Absatz.");
    expect(html).toMatch(/href="\/anfrage"[^>]*>Projekt anfragen</);
  });

  it("opens the form with the service's kind of work chosen", () => {
    const kitchens = render(
      <ServiceIntro
        title="Küchen"
        intro={["Erster Absatz."]}
        visual="kueche"
        requestType="kueche"
        slug="kuechen"
      />,
    );

    expect(kitchens).toMatch(/href="\/anfrage\?typ=kueche"[^>]*>Projekt/);
  });

  it("shows the service's photo at the top, first and never lazily", () => {
    expect(foreignImagesOf(html)).toEqual([]);
    expect(photosOf(html)).toEqual([4]);
    expect(altsOf(html)).toEqual([de.Photos["04"]]);
    expect(html).toContain('fetchPriority="high"');
    expect(html).not.toContain('loading="lazy"');
  });

  it("says what the photo shows in English on /en, and has none without a key", () => {
    const english = render(
      <ServiceIntro
        title="Kitchens"
        intro={["First paragraph."]}
        visual="kueche"
        requestType={null}
        slug="kuechen"
      />,
      "en",
    );
    const empty = render(
      <ServiceIntro
        title="Küchen"
        intro={["Erster Absatz."]}
        visual={null}
        requestType={null}
        slug="kuechen"
      />,
    );

    expect(altsOf(english)).toEqual([en.Photos["04"]]);
    expect(photosOf(empty)).toEqual([]);
    expect(empty).not.toContain("<img");
  });
});

describe("ServiceOverview", () => {
  const items = [
    { id: "a", text: "Aufmaß vor Ort" },
    { id: "b", text: "Montage" },
  ];

  it("shows what is included, the materials and the duration", () => {
    const html = render(
      <ServiceOverview
        included={items}
        materials={[{ id: "m", text: "Eiche" }]}
        duration="8–10 Wochen"
      />,
    );

    expect(html).toContain('aria-labelledby="ueberblick-titel"');
    expect(tagWithId(html, "ueberblick-titel")).toMatch(/^<h2 /);
    expect(html).toContain("Was dazugehört");
    expect(html).toContain("Aufmaß vor Ort");
    expect(html).toContain("Materialien");
    expect(html).toContain("Eiche");
    expect(html).toContain("Wie lange es dauert");
    expect(html).toContain("8–10 Wochen");
    // On paper, each title over a dimension line (session 77).
    expect(html).not.toContain("bg-moos");
    expect(count(html, /class="mass-line/g)).toBe(3);
  });

  it("leaves out an empty part", () => {
    const html = render(
      <ServiceOverview included={items} materials={[]} duration={null} />,
    );

    expect(html).toContain("Was dazugehört");
    expect(html).not.toContain("Materialien");
    expect(html).not.toContain("Wie lange es dauert");
  });

  it("is not there when everything is empty", () => {
    expect(
      render(<ServiceOverview included={[]} materials={[]} duration={null} />),
    ).toBe("");
  });
});

describe("ServiceProjects", () => {
  it("links each project and all projects, with the facts line", () => {
    const html = render(
      <ServiceProjects
        projects={[
          {
            id: 7,
            title: "Wohnküche in Eiche",
            slug: "wohnkueche-in-eiche",
            objectType: "Einfamilienhaus",
            year: 2025,
            visual: "kueche",
          },
        ]}
      />,
    );

    expect(html).toContain('aria-labelledby="referenzen-titel"');
    expect(html).toContain('href="/referenzen/wohnkueche-in-eiche"');
    expect(html).toMatch(
      /href="\/referenzen"[^>]*><span class="link-line">Alle Referenzen ansehen</,
    );
    expect(html).toContain("Einfamilienhaus, 2025");
    expect(tagWithId(html, "referenzen-titel")).toMatch(/^<h2 /);
    expect(count(html, /<h3[ >]/g)).toBe(1);
    // The card shows the project's photo (session 77), which says what it
    // shows; the h3 names the link.
    expect(foreignImagesOf(html)).toEqual([]);
    expect(photosOf(html)).toEqual([8]);
    expect(altsOf(html)).toEqual([de.Photos["08"]]);
  });

  it("fills the row: one wide card, two columns, three columns", () => {
    const projects = (length: number) =>
      Array.from({ length }, (_, index) => ({
        id: index + 1,
        title: `Referenz ${index + 1}`,
        slug: `referenz-${index + 1}`,
        objectType: "Altbau",
        year: 2024,
        visual: null,
      }));
    const list = (length: number) =>
      classesOf(
        render(<ServiceProjects projects={projects(length)} />).match(
          /<ul [^>]*>/,
        )?.[0] ?? "",
      );
    const card = (length: number) =>
      render(<ServiceProjects projects={projects(length)} />).match(
        /<a href="\/referenzen\/referenz-1"[^>]*>/,
      )?.[0];

    expect(list(1)).not.toContain("md:grid-cols-2");
    expect(card(1)).toContain("md:grid-cols-2");
    expect(list(2)).toContain("md:grid-cols-2");
    expect(list(2)).not.toContain("lg:grid-cols-3");
    expect(card(2)).not.toContain("md:grid-cols-2");
    expect(list(3)).toEqual(
      expect.arrayContaining(["md:grid-cols-2", "lg:grid-cols-3"]),
    );
  });

  it("is not there without projects", () => {
    expect(render(<ServiceProjects projects={[]} />)).toBe("");
  });
});

/*
 * The band «Erzählen Sie uns von Ihrem Projekt» at the foot of the pages
 * went with decision 15 (session 79): the footer asks for the project
 * (layout-shell.test.tsx, "Footer"), and the band's second links stand in
 * their places. The way to all services is the head of the overview of a
 * service; the way to all projects and to the open jobs: project-sections
 * and about-careers-sections.
 */
describe("the way to all services, where the band at the foot of a service had it", () => {
  it("stands at the right end of the head of the overview", () => {
    const html = render(
      <ServiceOverview included={[]} materials={[]} duration="8–10 Wochen" />,
    );
    const head = html.slice(0, html.indexOf("</h2>") + 200);
    expect(html).toMatch(
      /href="\/leistungen"[^>]*><span class="link-line">Alle Leistungen ansehen</,
    );
    expect(html.indexOf('href="/leistungen"')).toBeLessThan(
      html.indexOf("8–10 Wochen"),
    );
    expect(head).toContain('aria-label="Auf einen Blick"');
    expect(html).not.toContain("Erzählen Sie uns von Ihrem Projekt");
  });
});

describe("Process without a note", () => {
  it("shows the steps and the button but no empty sentence", () => {
    const html = render(
      <Process steps={[{ title: "Aufmaß vor Ort", text: "Wir messen." }]} />,
    );

    expect(html).toContain("Aufmaß vor Ort");
    expect(html).toMatch(/href="\/anfrage"/);
    expect(html).not.toContain("text-lead");
  });
});

import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { ProjectFacts } from "@/components/projects/ProjectFacts";
import { ProjectIntro } from "@/components/projects/ProjectIntro";
import { ProjectList } from "@/components/projects/ProjectList";
import { ProjectNeighbors } from "@/components/projects/ProjectNeighbors";
import { ProjectStory } from "@/components/projects/ProjectStory";
import type { ProjectCard as ProjectCardData } from "@/lib/content";
import { PROJECT_FILTER_PARAM, selectedService } from "@/lib/project-filter";
import de from "../../messages/de.json";
import en from "../../messages/en.json";
import {
  altsOf,
  foreignImagesOf,
  headingOf,
  photosOf,
  render,
  tagWithId,
} from "./support/render";

type MockHref =
  | string
  | {
      pathname: string;
      params?: Record<string, string>;
      query?: Record<string, string>;
    };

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
    ...rest
  }: {
    href: MockHref;
    className?: string;
    children: ReactNode;
    "aria-current"?: "page";
    "data-back-link"?: "";
  }) => {
    const path =
      typeof href === "string"
        ? href
        : href.pathname.replace(
            /\[(\w+)\]/g,
            (_, key: string) => href.params?.[key] ?? "",
          );
    const query =
      typeof href === "string" || !href.query
        ? ""
        : `?${new URLSearchParams(href.query)}`;
    return (
      <a
        href={`${path}${query}`}
        className={className}
        aria-current={rest["aria-current"]}
        data-back-link={rest["data-back-link"]}
      >
        {children}
      </a>
    );
  },
}));

const project = (
  id: number,
  slug: string,
  title: string,
  withVisual = true,
): ProjectCardData => ({
  id,
  title,
  slug,
  objectType: "Einfamilienhaus",
  year: 2025,
  visual: withVisual ? "kueche" : null,
});

const services = [
  { id: 1, title: "Küchen", slug: "kuechen" },
  { id: 2, title: "Türen", slug: "tueren" },
];

const count = (html: string, pattern: RegExp): number =>
  html.match(pattern)?.length ?? 0;

describe("selectedService", () => {
  it("finds the service named in the address, by language", () => {
    expect(selectedService({ leistung: "tueren" }, "de", services)?.id).toBe(2);
    expect(selectedService({ service: "kuechen" }, "en", services)?.slug).toBe(
      "kuechen",
    );
    expect(PROJECT_FILTER_PARAM).toEqual({ de: "leistung", en: "service" });
  });

  it("treats an unknown, empty, repeated or foreign parameter as no filter", () => {
    expect(selectedService({ leistung: "gibt-es-nicht" }, "de", services)).toBe(
      null,
    );
    expect(selectedService({ leistung: "" }, "de", services)).toBe(null);
    expect(
      selectedService({ leistung: ["kuechen", "tueren"] }, "de", services),
    ).toBe(null);
    expect(selectedService({ service: "kuechen" }, "de", services)).toBe(null);
    expect(selectedService({}, "de", services)).toBe(null);
  });
});

describe("ProjectCard", () => {
  it("links the whole card to the project, with the facts line", () => {
    const html = render(
      <ProjectCard
        project={project(7, "wohnkueche-in-eiche", "Wohnküche in Eiche")}
        headingLevel="h2"
      />,
    );

    expect(html).toMatch(/^<a href="\/referenzen\/wohnkueche-in-eiche"/);
    expect(html).toMatch(
      /<h2 [^>]*><span class="link-line[^"]*">Wohnküche in Eiche<\/span><\/h2>/,
    );
    expect(html).toContain("Einfamilienhaus, 2025");
  });

  it("shows the project's photo, which says what it shows, and opens", () => {
    // Session 77: photos instead of drawings; the card opens once.
    const html = render(
      <ProjectCard
        project={project(7, "wohnkueche-in-eiche", "Wohnküche in Eiche")}
        headingLevel="h2"
      />,
    );

    expect(foreignImagesOf(html)).toEqual([]);
    expect(photosOf(html)).toEqual([8]);
    expect(altsOf(html)).toEqual([de.Photos["08"]]);
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('class="mass-line');
  });

  it("has no photo without a key", () => {
    const html = render(
      <ProjectCard
        project={project(2, "innentueren", "Innentüren", false)}
        headingLevel="h3"
      />,
    );

    expect(photosOf(html)).toEqual([]);
    expect(html).not.toContain("<img");
  });
});

describe("ProjectList", () => {
  const projects = [
    project(1, "wohnkueche-in-eiche", "Wohnküche in Eiche"),
    project(2, "innentueren", "Innentüren", false),
  ];

  it("is named by the page's only h1, with an h2 per card", () => {
    const html = render(
      <ProjectList
        projects={projects}
        services={services}
        selected={null}
        filterParam="leistung"
      />,
    );

    expect(count(html, /<h1[ >]/g)).toBe(1);
    expect(tagWithId(html, "referenzen-titel")).toMatch(/^<h1 /);
    expect(html).toContain('aria-labelledby="referenzen-titel"');
    expect(headingOf(html, "referenzen-titel")).toBe("Referenzen");
    expect(count(html, /<h2[ >]/g)).toBe(2);
    expect(html).toContain('href="/referenzen/wohnkueche-in-eiche"');
    expect(foreignImagesOf(html)).toEqual([]);
    expect(photosOf(html)).toEqual([8]);
  });

  it("has a named filter of links with the service in the address", () => {
    const html = render(
      <ProjectList
        projects={projects}
        services={services}
        selected={null}
        filterParam="leistung"
      />,
    );

    expect(html).toContain(
      '<nav aria-label="Referenzen nach Leistung filtern"',
    );
    // The label stands in the line of a light tab (session 78).
    expect(html).toMatch(
      /href="\/referenzen"[^>]*aria-current="page"[^>]*>(?:<span [^>]*>)?Alle</,
    );
    expect(html).toMatch(
      /href="\/referenzen\?leistung=kuechen"[^>]*>(?:<span [^>]*>)?Küchen</,
    );
    expect(html).toMatch(
      /href="\/referenzen\?leistung=tueren"[^>]*>(?:<span [^>]*>)?Türen</,
    );
    expect(count(html, /aria-current="page"/g)).toBe(1);
  });

  it("marks the chosen service as current: a light tab that keeps its line", () => {
    const html = render(
      <ProjectList
        projects={projects.slice(0, 1)}
        services={services}
        selected="kuechen"
        filterParam="leistung"
      />,
    );

    const current = html.match(
      /<a [^>]*aria-current="page"[^>]*><span class="link-line[^"]*">[^<]*</,
    )?.[0];
    expect(current).toContain("?leistung=kuechen");
    // Until session 78 framed buttons, the chosen one filled with ink,
    // as heavy as "Projekt anfragen" (docs/design-audit.md, G9). Now
    // words on a 44px target; the chosen one keeps the line under it
    // ([aria-current] > .link-line in globals.css).
    expect(html).not.toMatch(/bg-graphit|border-feldrand/);
    const tabs =
      html.match(/<a [^>]*href="\/referenzen(\?[^"]*)?"[^>]*>/g) ?? [];
    expect(tabs).toHaveLength(services.length + 1);
    for (const tab of tabs) expect(tab).toContain("min-h-11");
    expect(count(html, /<h2[ >]/g)).toBe(1);
  });

  it("says so when the service has no projects", () => {
    const html = render(
      <ProjectList
        projects={[]}
        services={services}
        selected="tueren"
        filterParam="leistung"
      />,
    );

    expect(html).toContain(
      "Aus diesem Bereich zeigen wir noch keine Referenzen.",
    );
    expect(html).not.toContain("<h2");
  });

  it("is in English on /en", () => {
    const html = render(
      <ProjectList
        projects={projects}
        services={services}
        selected={null}
        filterParam="service"
      />,
      "en",
    );

    expect(headingOf(html, "referenzen-titel")).toBe("Projects");
    expect(html).toMatch(/aria-current="page"[^>]*>(?:<span [^>]*>)?All</);
    expect(html).toContain('href="/referenzen?service=kuechen"');
  });
});

describe("ProjectIntro", () => {
  const facts = {
    objectType: "Einfamilienhaus",
    year: 2025,
    duration: "9 Wochen",
    material: "Eiche, geölt",
  };

  it("has the h1, the object and the year above it, and the service link", () => {
    const html = render(
      <ProjectIntro
        title="Wohnküche in Eiche"
        facts={facts}
        service={{ title: "Küchen", slug: "kuechen" }}
        visual="kueche"
        slug="wohnkueche-in-eiche"
      />,
    );

    expect(tagWithId(html, "referenz-titel")).toMatch(/^<h1 /);
    expect(html).toContain('aria-labelledby="referenz-titel"');
    expect(headingOf(html, "referenz-titel")).toBe("Wohnküche in Eiche");
    expect(html).toContain("Einfamilienhaus · 2025");
    expect(html).toContain("Leistung");
    expect(html).toMatch(
      /href="\/leistungen\/kuechen"[^>]*><span class="link-line">Küchen</,
    );
  });

  it("has the way back to the list above the title, before the line of facts (decision 16)", () => {
    const intro = (locale: "de" | "en") =>
      render(
        <ProjectIntro
          title="Wohnküche in Eiche"
          facts={facts}
          service={null}
          visual="kueche"
          slug="wohnkueche-in-eiche"
        />,
        locale,
      );
    const html = intro("de");

    // A link of the site to the list, so the page changes softly and the
    // photo can flow back into its card; the arrow comes before the word.
    const link = html.match(/<a [^>]*data-back-link=""[^>]*>.*?<\/a>/)?.[0];
    expect(link).toContain('href="/referenzen"');
    expect(link).toMatch(
      /<svg [^>]*rotate-180[^>]*>.*<\/svg><span class="link-line self-baseline">Referenzen<\/span>/,
    );
    expect(link).toContain("min-h-11");
    expect(html.indexOf("data-back-link")).toBeLessThan(
      html.indexOf("Einfamilienhaus · 2025"),
    );
    expect(html.indexOf("Einfamilienhaus · 2025")).toBeLessThan(
      html.indexOf('id="referenz-titel"'),
    );
    // The list is «Projects» in English, as in the menu and on its page.
    expect(en.ProjectPage.back).toBe(en.Navigation.projects);
    expect(de.ProjectPage.back).toBe(de.Navigation.projects);
    expect(intro("en")).toMatch(
      /data-back-link=""[^>]*>.*?<span class="link-line self-baseline">Projects<\/span>/,
    );
  });

  it("shows the project's photo at the top, first, saying what it shows", () => {
    const html = render(
      <ProjectIntro
        title="Wohnküche in Eiche"
        facts={facts}
        service={null}
        visual="kueche"
        slug="wohnkueche-in-eiche"
      />,
    );

    expect(foreignImagesOf(html)).toEqual([]);
    expect(photosOf(html)).toEqual([8]);
    expect(altsOf(html)).toEqual([de.Photos["08"]]);
    expect(html).toContain('fetchPriority="high"');
    expect(
      altsOf(
        render(
          <ProjectIntro
            title="Open-plan kitchen"
            facts={facts}
            service={null}
            visual="kueche"
            slug="wohnkueche-in-eiche"
          />,
          "en",
        ),
      ),
    ).toEqual([en.Photos["08"]]);
  });

  it("leaves out the service row when the service is unknown", () => {
    const html = render(
      <ProjectIntro
        title="Wohnküche in Eiche"
        facts={facts}
        service={null}
        visual={null}
        slug="wohnkueche-in-eiche"
      />,
    );

    expect(html).not.toContain("Leistung");
    expect(html).not.toContain("<img");
  });
});

describe("ProjectFacts", () => {
  it("has the four facts, each over a dimension line", () => {
    const html = render(
      <ProjectFacts
        facts={{
          objectType: "Einfamilienhaus",
          year: 2025,
          duration: "9 Wochen",
          material: "Eiche, geölt",
        }}
      />,
    );

    for (const [label, value] of [
      ["Objekt", "Einfamilienhaus"],
      ["Jahr", "2025"],
      ["Dauer", "9 Wochen"],
      ["Material", "Eiche, geölt"],
    ]) {
      expect(html).toMatch(
        new RegExp(
          `<dt [^>]*>${label}</dt><dd [^>]*>${value}<span aria-hidden="true" class="mass-line`,
        ),
      );
    }
    expect(html).toContain('data-motion="stagger"');
  });
});

describe("ProjectStory", () => {
  it("is named by its two h2, on paper, their lines rising in", () => {
    const html = render(
      <ProjectStory
        challenge={["Viel Stauraum.", "Keine Oberschränke."]}
        solution={["Eine Schrankwand bis unter die Decke."]}
      />,
    );

    expect(html).toContain('aria-labelledby="aufgabe-titel loesung-titel"');
    expect(html).not.toContain("bg-moos");
    for (const id of ["aufgabe-titel", "loesung-titel"]) {
      expect(tagWithId(html, id)).toMatch(/^<h2 /);
      expect(tagWithId(html, id)).toContain('data-motion="lines"');
    }
    // Only the solution opens in the lead size.
    expect(html).toMatch(/text-lead">Eine Schrankwand/);
    expect(html.match(/text-lead/g)).toHaveLength(1);
    expect(headingOf(html, "aufgabe-titel")).toBe("Die Aufgabe");
    expect(headingOf(html, "loesung-titel")).toBe("Unsere Lösung");
    expect(html).toContain("Keine Oberschränke.");
    expect(html).toContain("lg:grid-cols-12");
  });

  it("leaves out an empty part, and everything when both are empty", () => {
    const html = render(<ProjectStory challenge={["Text."]} solution={[]} />);
    expect(html).not.toContain("Unsere Lösung");
    expect(html).toContain('aria-labelledby="aufgabe-titel"');
    expect(render(<ProjectStory challenge={[]} solution={[]} />)).toBe("");
  });
});

describe("ProjectNeighbors", () => {
  const previous = project(1, "garderobe", "Garderobe mit Sitzbank");
  const next = project(3, "buecherwand", "Bücherwand im Wohnzimmer");

  it("links the previous and the next project", () => {
    const html = render(<ProjectNeighbors previous={previous} next={next} />);

    expect(html).toContain('aria-labelledby="weitere-titel"');
    expect(tagWithId(html, "weitere-titel")).toMatch(/^<h2 /);
    expect(html).toMatch(
      /href="\/referenzen\/garderobe"[\s\S]*Vorherige Referenz[\s\S]*Garderobe mit Sitzbank/,
    );
    expect(html).toMatch(
      /href="\/referenzen\/buecherwand"[\s\S]*Nächste Referenz[\s\S]*Bücherwand im Wohnzimmer/,
    );
    expect(count(html, /<h3[ >]/g)).toBe(2);
  });

  it("leads to all projects from its head, where the band at the foot of the page did until session 79", () => {
    const html = render(<ProjectNeighbors previous={previous} next={next} />);
    expect(html).toMatch(
      /href="\/referenzen"[^>]*><span class="link-line">Alle Referenzen ansehen</,
    );
    // In the head, before the cards.
    expect(html.indexOf('href="/referenzen"')).toBeLessThan(
      html.indexOf('href="/referenzen/garderobe"'),
    );
  });

  it("puts a pair side by side, two of four columns each", () => {
    const html = render(<ProjectNeighbors previous={previous} next={next} />);
    expect(html).toContain("md:grid-cols-4");
    expect(count(html, /<li class="md:col-span-2">/g)).toBe(2);
    expect(html).not.toContain("md:col-start-2");
  });

  it("centres the only neighbour, when there are two projects", () => {
    for (const html of [
      render(<ProjectNeighbors previous={null} next={next} />),
      render(<ProjectNeighbors previous={previous} next={null} />),
    ]) {
      expect(count(html, /<li /g)).toBe(1);
      expect(html).toContain('<li class="md:col-span-2 md:col-start-2">');
    }
    expect(
      render(<ProjectNeighbors previous={null} next={next} />),
    ).not.toContain("Vorherige Referenz");
    expect(
      render(<ProjectNeighbors previous={previous} next={null} />),
    ).not.toContain("Nächste Referenz");
  });

  it("is not there for the only project", () => {
    expect(render(<ProjectNeighbors previous={null} next={null} />)).toBe("");
  });
});

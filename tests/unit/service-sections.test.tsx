import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { Process } from "@/components/home/Process";
import { RequestCta } from "@/components/sections/RequestCta";
import { ServiceIntro } from "@/components/services/ServiceIntro";
import { ServiceList } from "@/components/services/ServiceList";
import { ServiceOverview } from "@/components/services/ServiceOverview";
import { ServiceProjects } from "@/components/services/ServiceProjects";
import type { ServiceCard } from "@/lib/content";
import de from "../../messages/de.json";
import en from "../../messages/en.json";
import {
  classesOf,
  drawingsOf,
  otherImagesOf,
  render,
  tagWithId,
} from "./support/render";

/* next-intl's Link needs a Next.js request: here it is a plain <a>. */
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

/** The opening tags of the frames of pictures drawn in code (CodeVisual). */
const visuals = (html: string): string[] =>
  html.match(/<div [^>]*class="visual-frame [^>]*>/g) ?? [];

describe("ServiceList", () => {
  const html = render(<ServiceList services={services} />);

  it("is named by the page's only h1", () => {
    expect(count(html, /<h1[ >]/g)).toBe(1);
    expect(tagWithId(html, "leistungen-titel")).toMatch(/^<h1 /);
    expect(html).toContain('aria-labelledby="leistungen-titel"');
    expect(html).toContain(">Leistungen</h1>");
  });

  it("links every card to its service page, with an h2 title", () => {
    expect(html).toContain('href="/leistungen/kuechen"');
    expect(html).toContain('href="/leistungen/tueren"');
    expect(count(html, /<h2[ >]/g)).toBe(2);
    expect(html).toContain("Innentüren aus Holz.");
  });

  it("draws the pictures in code, decorative, and keeps the frame without a motif", () => {
    const frames = visuals(html);

    expect(otherImagesOf(html)).toEqual([]);
    expect(frames).toHaveLength(2);
    for (const frame of frames) {
      expect(frame).toContain('aria-hidden="true"');
      expect(frame).toContain("aspect-4/3");
    }
    expect(html).not.toContain('role="img"');
    // The motif of the kitchens is drawn, the card without one stays empty.
    expect(html).toMatch(/class="visual-frame [^"]*"><div/);
    expect(html).toMatch(/class="visual-frame [^"]*"><\/div>/);
  });

  it("is in English on /en", () => {
    const english = render(<ServiceList services={services} />, "en");
    expect(english).toContain(">Services</h1>");
  });
});

describe("ServiceIntro", () => {
  const html = render(
    <ServiceIntro
      title="Küchen"
      intro={["Erster Absatz.", "Zweiter Absatz."]}
      visual="kueche"
      requestType={null}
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
      />,
    );

    expect(kitchens).toMatch(/href="\/anfrage\?typ=kueche"[^>]*>Projekt/);
  });

  it("draws the service's motif as an image with its caption, 4:3 on the phone and 3:2 from md", () => {
    const [frame] = visuals(html);

    expect(otherImagesOf(html)).toEqual([]);
    expect(visuals(html)).toHaveLength(1);
    expect(drawingsOf(html)).toHaveLength(1);
    expect(drawingsOf(html)[0]).toContain(`alt="${de.Visuals.kueche}"`);
    expect(frame).toContain("aspect-4/3 md:aspect-3/2");
  });

  it("has the English caption on /en and an empty frame without a motif", () => {
    const english = render(
      <ServiceIntro
        title="Kitchens"
        intro={["First paragraph."]}
        visual="kueche"
        requestType={null}
      />,
      "en",
    );
    const empty = render(
      <ServiceIntro
        title="Küchen"
        intro={["Erster Absatz."]}
        visual={null}
        requestType={null}
      />,
    );

    expect(english).toContain(`alt="${en.Visuals.kueche}"`);
    const [frame] = visuals(empty);
    expect(frame).toContain('aria-hidden="true"');
    expect(frame).toContain("md:aspect-3/2");
    expect(empty).not.toContain('role="img"');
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
    expect(html).toContain("bg-moos");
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
    // The card's picture is drawn in code and decorative: the h3 names the link.
    expect(otherImagesOf(html)).toEqual([]);
    expect(visuals(html)).toHaveLength(1);
    expect(visuals(html)[0]).toContain('aria-hidden="true"');
    expect(html).not.toContain('role="img"');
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

describe("RequestCta", () => {
  it("is a band under a line with the request button and the optional link", () => {
    const html = render(
      <RequestCta link={{ href: "/leistungen", label: "Alle Leistungen" }} />,
    );

    expect(html).toContain('aria-labelledby="anfrage-titel"');
    // On the paper of the page: the line alone sets the band off.
    expect(html).toMatch(/<section [^>]*class="[^"]*border-t border-linie /);
    expect(html).not.toContain("bg-weiss");
    expect(html).toContain("Erzählen Sie uns von Ihrem Projekt");
    expect(html).toMatch(/href="\/anfrage"[^>]*>Projekt anfragen</);
    expect(html).toMatch(
      /href="\/leistungen"[^>]*><span class="link-line">Alle Leistungen</,
    );
  });

  it("has only the button without a link", () => {
    const html = render(<RequestCta />);
    expect(count(html, /<a /g)).toBe(1);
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

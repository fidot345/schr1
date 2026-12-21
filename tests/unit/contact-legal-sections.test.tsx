import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ContactDetails } from "@/components/contact/ContactDetails";
import { PageNotFound } from "@/components/errors/PageNotFound";
import { LegalPage } from "@/components/legal/LegalPage";
import type {
  ContactDetails as ContactData,
  RichTextState,
} from "@/lib/content";
import { displayEm } from "@/lib/display-type";
import { headingOf, photosOf, render, tagWithId } from "./support/render";

/* next-intl's Link needs a Next.js request: here it is a plain <a>. */
vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    className,
    children,
  }: {
    href: string;
    className?: string;
    children: ReactNode;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

const count = (html: string, pattern: RegExp): number =>
  html.match(pattern)?.length ?? 0;

const CONTACT: ContactData = {
  company: {
    name: "Schreinerei Tannrieder",
    logoWord: "Tannrieder",
    owner: "Johannes Tannrieder",
    street: "Werkstattweg 4",
    postalCode: "85999",
    city: "Wendelfing",
    phone: "089 99998 412",
    email: "info@tannrieder.example",
  },
  openingHours: [
    { id: "a", days: "Mo–Do", hours: "7:00–16:30" },
    { id: "b", days: "Fr", hours: "7:00–12:00" },
  ],
  serviceArea: ["Im Umkreis von etwa 40 km.", "Mit eigenem Team."],
  tagline: null,
  vacation: null,
};

const text = (value: string, format = 0) => ({
  type: "text",
  version: 1,
  text: value,
  format,
});

const block = (type: string, children: unknown[], extra = {}) => ({
  type,
  version: 1,
  children,
  ...extra,
});

const state = (...children: unknown[]): RichTextState => ({
  root: {
    type: "root",
    version: 1,
    direction: "ltr",
    format: "",
    indent: 0,
    children: children as RichTextState["root"]["children"],
  },
});

const LEGAL = state(
  block("heading", [text("Konzeptprojekt")], { tag: "h1" }),
  block("paragraph", [text("Erster Absatz mit "), text("fett", 1)]),
  block("paragraph", []),
  block("heading", [text("Kleiner")], { tag: "h3" }),
  block(
    "list",
    [
      block("listitem", [text("Hosting")], { value: 1 }),
      block("listitem", [text("Formulare")], { value: 2 }),
    ],
    { tag: "ul", listType: "bullet" },
  ),
  block(
    "paragraph",
    [
      block("link", [text("Vercel")], {
        fields: { linkType: "custom", url: "https://vercel.com", newTab: true },
      }),
      text(" und "),
      block("link", [text("eine Seite")], {
        fields: { linkType: "internal", doc: { relationTo: "services" } },
      }),
    ],
    {},
  ),
  { type: "upload", version: 1, value: 4, relationTo: "media" },
);

describe("ContactDetails", () => {
  it("is the page's h1 with the lead text", () => {
    const html = render(<ContactDetails {...CONTACT} />);

    expect(count(html, /<h1/g)).toBe(1);
    // Across the column where it fits, never smaller than the display
    // size (decision 16, session 80; the display size since decision 15):
    // the title's width in ems comes with it.
    const title = tagWithId(html, "kontakt-titel");
    expect(title).toContain('class="text-balance title-fit"');
    const width = displayEm("Kontakt");
    expect(title).toContain(
      `style="--title-em:${width};--title-word-em:${width}"`,
    );
    expect(html).toContain('aria-labelledby="kontakt-titel"');
    expect(headingOf(html, "kontakt-titel")).toBe("Kontakt");
    // The windows of a workshop beside it (photo 20, by block), first.
    expect(photosOf(html)).toEqual([20]);
    expect(html).toContain('fetchPriority="high"');
    expect(html).toContain("Am schnellsten erreichen Sie uns telefonisch");
  });

  it("calls through tel:, writes through mailto: and has the address", () => {
    const html = render(<ContactDetails {...CONTACT} />);

    expect(html).toMatch(
      /<a href="tel:\+498999998412" class="[^"]*text-tel-lg[^"]*">089 99998 412<\/a>/,
    );
    expect(html).toContain(
      '<a href="mailto:info@tannrieder.example">info@tannrieder.example</a>',
    );
    expect(html).toContain(
      "Schreinerei Tannrieder<br/>Werkstattweg 4<br/>85999 Wendelfing</address>",
    );
  });

  it("has the hours with 'Uhr', where we work and the request button", () => {
    const html = render(<ContactDetails {...CONTACT} />);

    expect(html).toContain(
      'Öffnungszeiten<span aria-hidden="true" class="mass-line',
    );
    expect(html).toContain(
      '<dt class="font-medium">Mo–Do</dt><dd>7:00–16:30 Uhr</dd>',
    );
    expect(html).toContain(
      'Wo wir arbeiten<span aria-hidden="true" class="mass-line',
    );
    expect(html).toContain("Im Umkreis von etwa 40 km.</p>");
    expect(html).toContain("Mit eigenem Team.</p>");
    expect(html).toMatch(/<a href="\/anfrage"[^>]*>Projekt anfragen<svg/);
    expect(html).not.toContain("<iframe");
    expect(html).not.toContain("<form");
  });

  it("leaves out 'where we work' when the field is empty", () => {
    const html = render(<ContactDetails {...CONTACT} serviceArea={[]} />);

    expect(html).not.toContain("Wo wir arbeiten");
  });

  it("is in English on /en, without 'Uhr'", () => {
    const html = render(
      <ContactDetails
        {...CONTACT}
        openingHours={[{ id: "a", days: "Mon–Thu", hours: "7:00–16:30" }]}
      />,
      "en",
    );

    expect(headingOf(html, "kontakt-titel")).toBe("Contact");
    expect(html).toContain("<dd>7:00–16:30</dd>");
    expect(html).toContain("Opening hours<span");
    expect(html).toContain("Where we work<span");
    expect(html).toContain(">Request a project<svg");
  });
});

describe("LegalPage", () => {
  it("is the page's h1, and a heading of the text is at most an h2", () => {
    const html = render(
      <LegalPage titleId="impressum-titel" title="Impressum" body={LEGAL} />,
    );

    expect(count(html, /<h1/g)).toBe(1);
    expect(tagWithId(html, "impressum-titel")).toContain("title-fit");
    expect(html).toContain('aria-labelledby="impressum-titel"');
    expect(html).toMatch(/<h2 class="[^"]*text-h3[^"]*">Konzeptprojekt<\/h2>/);
    expect(html).toMatch(/<h3 class="[^"]*text-h4[^"]*">Kleiner<\/h3>/);
  });

  it("has the paragraphs, lists and formatting, and no empty paragraph", () => {
    const html = render(
      <LegalPage titleId="impressum-titel" title="Impressum" body={LEGAL} />,
    );

    expect(html).toContain(
      '<p class="mt-4">Erster Absatz mit <strong>fett</strong></p>',
    );
    expect(html).not.toContain("<p><br/></p>");
    expect(html).toMatch(/<ul class="[^"]*list-disc[^"]*">/);
    expect(count(html, /<li/g)).toBe(2);
    expect(html).toContain("max-w-[34em]");
  });

  it("links to the web, but not to documents or photos", () => {
    const html = render(
      <LegalPage titleId="impressum-titel" title="Impressum" body={LEGAL} />,
    );

    expect(html).toContain(
      '<a href="https://vercel.com" target="_blank" rel="noopener noreferrer">Vercel</a>',
    );
    expect(html).toContain(" und eine Seite</p>");
    expect(html).not.toContain('href="#"');
    expect(html).not.toContain("<img");
  });

  it("puts the concept note in a Moos box above the text when asked", () => {
    const plain = render(
      <LegalPage
        titleId="datenschutz-titel"
        title="Datenschutz"
        body={LEGAL}
      />,
    );
    const withNote = render(
      <LegalPage
        titleId="impressum-titel"
        title="Impressum"
        body={LEGAL}
        conceptNote
      />,
    );

    expect(plain).not.toContain("Konzeptprojekt – ");
    expect(withNote).toMatch(
      /<p [^>]*class="[^"]*bg-moos[^"]*font-medium[^"]*">Konzeptprojekt – die Schreinerei Tannrieder ist ein fiktives Unternehmen.<\/p>/,
    );
    expect(withNote.indexOf("bg-moos")).toBeLessThan(
      withNote.indexOf(">Konzeptprojekt</h2>"),
    );
  });

  it("writes the concept note in English on /en", () => {
    const html = render(
      <LegalPage
        titleId="impressum-titel"
        title="Imprint"
        body={LEGAL}
        conceptNote
      />,
      "en",
    );

    expect(html).toContain(
      "Concept project – Schreinerei Tannrieder is a fictitious company.",
    );
  });
});

describe("PageNotFound", () => {
  it("is one h1 with a short text and three ways on", () => {
    const html = render(<PageNotFound />);

    expect(count(html, /<h1/g)).toBe(1);
    expect(tagWithId(html, "nicht-gefunden-titel")).toContain("title-fit");
    expect(headingOf(html, "nicht-gefunden-titel")).toBe(
      "Seite nicht gefunden",
    );
    expect(html).toMatch(/<a href="\/"[^>]*>Zur Startseite<svg/);
    expect(html).toMatch(/<a href="\/leistungen"[^>]*>Unsere Leistungen<\/a>/);
    expect(html).toMatch(
      /<a href="\/kontakt"[^>]*><span class="link-line">Kontakt aufnehmen<\/span><\/a>/,
    );
  });

  it("is in English on /en", () => {
    const html = render(<PageNotFound />, "en");

    expect(headingOf(html, "nicht-gefunden-titel")).toBe("Page not found");
    expect(html).toContain(">Go to the home page<svg");
    expect(html).toContain(">Our services</a>");
    expect(html).toContain(">Get in touch</span></a>");
  });
});

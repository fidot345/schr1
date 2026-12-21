import { readdirSync, readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import {
  ArrowRightIcon,
  CloseIcon,
  ErrorIcon,
  MenuIcon,
  PhoneIcon,
} from "@/components/ui/icons";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SlashWords } from "@/components/ui/SlashWords";
import { StepNumber } from "@/components/ui/StepNumber";
import { TextLink } from "@/components/ui/TextLink";
import { Words } from "@/components/ui/Words";
import {
  classesOf,
  headingOf,
  render,
  tagWithId,
  textOf,
} from "./support/render";

/*
 * next-intl's Link needs a Next.js request. In these tests it is a plain <a>
 * marked with data-intl-link, so we can see which element was chosen.
 */
vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    className,
    children,
  }: {
    href: string | { pathname: string };
    className?: string;
    children: ReactNode;
  }) => (
    <a
      href={typeof href === "string" ? href : href.pathname}
      className={className}
      data-intl-link=""
    >
      {children}
    </a>
  ),
}));

describe("Button", () => {
  it("is a primary 52px button, filled with Tannengrün, by default and never submits by accident", () => {
    const html = render(<Button>Projekt anfragen</Button>);

    expect(html).toMatch(/^<button type="button"/);
    expect(classesOf(html)).toEqual(
      expect.arrayContaining([
        "min-h-13",
        "px-7",
        // Decision 15 (session 79): the main action is green, with paper
        // text (filled ink until then); the darker green answers the mouse.
        "border-tannengruen",
        "bg-tannengruen",
        "text-papier",
        "hover:bg-tannengruen-dunkel",
        "text-label",
      ]),
    );
  });

  it("ends with an arrow when asked: the arrow moves under the mouse", () => {
    const html = render(<Button arrow>Projekt anfragen</Button>);

    expect(html.indexOf("<svg")).toBeGreaterThan(
      html.indexOf("Projekt anfragen"),
    );
    expect(html).toMatch(/<svg [^>]*class="[^"]*arrow-shift/);
    expect(render(<Button>Projekt anfragen</Button>)).not.toContain("<svg");
  });

  it("takes the type of a form button", () => {
    expect(render(<Button type="submit">Senden</Button>)).toMatch(
      /^<button type="submit"/,
    );
  });

  it("secondary has the thin frame of a field and the same padding", () => {
    expect(
      classesOf(render(<Button variant="secondary">Jobs bei uns</Button>)),
    ).toEqual(
      expect.arrayContaining([
        "border",
        "border-feldrand",
        "text-graphit",
        "px-7",
        "hover:bg-graphit",
        "hover:text-papier",
      ]),
    );
  });

  it("light is the filled button of the dark bands, bar the one of the header", () => {
    expect(
      classesOf(render(<Button variant="light">Jobs bei uns</Button>)),
    ).toEqual(expect.arrayContaining(["bg-papier", "text-graphit"]));
    // The header's button takes the colours of the bar it stands on.
    expect(
      classesOf(render(<Button variant="bar">Projekt anfragen</Button>)),
    ).toEqual(
      // The action colours of the bar: green on paper, paper over the
      // dark first screen (decision 15).
      expect.arrayContaining(["bg-(--bar-action)", "text-(--bar-action-ink)"]),
    );
  });

  it("text has no frame, no background and no side padding", () => {
    const classes = classesOf(render(<Button variant="text">Mehr</Button>));

    expect(classes).toEqual(
      expect.arrayContaining(["underline", "px-0", "text-graphit"]),
    );
    expect(classes.filter((name) => /^(bg|border)-/.test(name))).toEqual([]);
  });

  it("is 48px in the header and 44px as the menu button", () => {
    expect(
      classesOf(render(<Button size="header">Projekt anfragen</Button>)),
    ).toEqual(expect.arrayContaining(["min-h-12", "text-label", "px-5.5"]));
    // The menu button is a word with its icon, in the ink of the bar.
    const menu = classesOf(render(<Button variant="menu">Menü</Button>));
    expect(menu).toEqual(
      expect.arrayContaining(["min-h-11", "px-0", "text-(--bar-ink)"]),
    );
    expect(menu.filter((name) => /^(bg|border)-/.test(name))).toEqual([]);
  });

  it("can take the whole width and carry an icon before the label", () => {
    const html = render(
      <Button fullWidth icon={<PhoneIcon />}>
        Anrufen
      </Button>,
    );

    expect(classesOf(html)).toContain("w-full");
    expect(html.indexOf("<svg")).toBeLessThan(html.indexOf("Anrufen"));
  });

  it("passes attributes through", () => {
    expect(
      render(
        <Button variant="menu" aria-expanded="false">
          Menü
        </Button>,
      ),
    ).toContain('aria-expanded="false"');
  });
});

describe("ButtonLink", () => {
  it("is a plain anchor for a phone number, an e-mail address and an anchor", () => {
    expect(
      render(<ButtonLink href="tel:+498999998412">Anrufen</ButtonLink>),
    ).toMatch(/^<a [^>]*href="tel:\+498999998412"/);
    expect(
      render(<ButtonLink href="mailto:a@b.example">Mail</ButtonLink>),
    ).toContain('href="mailto:a@b.example"');
    expect(render(<ButtonLink href="#projekte">Weiter</ButtonLink>)).toContain(
      'href="#projekte"',
    );
  });

  it("looks like the button of the same variant", () => {
    expect(
      classesOf(
        render(
          <ButtonLink href="#" variant="secondary">
            Jobs bei uns
          </ButtonLink>,
        ),
      ),
    ).toEqual(
      expect.arrayContaining(["border-feldrand", "min-h-13", "no-underline"]),
    );
  });

  it("goes through next-intl's Link for a page of the site", () => {
    const page = render(<ButtonLink href="/kontakt">Kontakt</ButtonLink>);

    expect(page).toContain("data-intl-link");
    expect(page).toContain('href="/kontakt"');
  });

  it("does not use it for anything that leaves the router", () => {
    for (const href of [
      "tel:+498999998412",
      "mailto:a@b.example",
      "#projekte",
      "https://example.org/",
    ] as const) {
      expect(render(<ButtonLink href={href}>x</ButtonLink>)).not.toContain(
        "data-intl-link",
      );
    }
  });
});

describe("TextLink", () => {
  it("is a label over a line that the mouse draws anew, by default", () => {
    const html = render(<TextLink href="#">Alle Referenzen ansehen</TextLink>);

    expect(classesOf(html)).toEqual(
      expect.arrayContaining(["text-label", "no-underline", "min-h-11"]),
    );
    expect(html).toContain(
      '<span class="link-line">Alle Referenzen ansehen</span>',
    );
    expect(html).not.toContain("<svg");
  });

  it("can end with an arrow, to the right or down the page", () => {
    const right = render(
      <TextLink href="#" arrow>
        Alle Referenzen ansehen
      </TextLink>,
    );
    const down = render(
      <TextLink href="#" arrow="down">
        Animation überspringen
      </TextLink>,
    );

    expect(right).toMatch(/<\/span><svg [^>]*class="[^"]*arrow-shift/);
    expect(down).toMatch(/<\/span><svg /);
    expect(down).not.toContain("arrow-shift");
  });

  it("can begin with an arrow that points back, the way to a list (decision 16)", () => {
    const html = render(
      <TextLink href="#" arrow="back">
        Referenzen
      </TextLink>,
    );

    // The same thin arrow, turned round, before the label; none after it.
    // The word keeps the link's baseline, so the link sits on the line of
    // a text beside it; the padding holds the word in the middle of 44px.
    expect(html).toMatch(
      /<a [^>]*><svg [^>]*class="[^"]*\barrow-shift rotate-180"[^>]*>.*<\/svg><span class="link-line self-baseline">Referenzen<\/span><\/a>/,
    );
    expect(html.split("<svg")).toHaveLength(2);
    expect(classesOf(html)).toEqual(
      expect.arrayContaining(["min-h-11", "items-center", "py-2.5"]),
    );
  });

  it("plain has no extra classes, the base styles for links do the work", () => {
    expect(
      render(
        <TextLink href="#" tone="plain">
          Mail
        </TextLink>,
      ),
    ).not.toContain("class=");
  });

  it("muted is small and Schiefer", () => {
    expect(
      classesOf(
        render(
          <TextLink href="#" tone="muted">
            Animation überspringen
          </TextLink>,
        ),
      ),
    ).toEqual(expect.arrayContaining(["text-xs", "text-schiefer"]));
  });
});

describe("Container", () => {
  it("is as wide as the page (1440px) with the fluid side margin", () => {
    expect(classesOf(render(<Container>x</Container>))).toEqual([
      "mx-auto",
      "max-w-page",
      "px-gutter",
    ]);
  });
});

describe("Section", () => {
  it("is named by its heading", () => {
    expect(render(<Section labelledBy="a-titel">x</Section>)).toMatch(
      /^<section aria-labelledby="a-titel"/,
    );
  });

  it("keeps the air of the look above: one fluid space, 96px on a phone to 200px", () => {
    expect(classesOf(render(<Section labelledBy="a">x</Section>))).toEqual([
      "pt-section",
    ]);
  });

  it("dark is a Nacht band with paper text, a light focus ring and its own link colour", () => {
    const html = render(
      <Section variant="dark" labelledBy="a">
        x
      </Section>,
    );

    expect(classesOf(html)).toEqual(
      expect.arrayContaining([
        "bg-nacht",
        "text-papier",
        "py-section",
        "mt-section",
        "focus-ring-light",
        "[--link-rest:var(--color-stein)]",
      ]),
    );
    expect(html).toContain('data-band=""');
  });

  it("moos is a Moos band", () => {
    expect(
      classesOf(
        render(
          <Section variant="moos" labelledBy="a">
            x
          </Section>,
        ),
      ),
    ).toEqual(expect.arrayContaining(["bg-moos", "md:py-24", "mt-section"]));
  });

  it("puts a band right against the band before it", () => {
    for (const variant of ["dark", "moos", "line"] as const) {
      const html = render(
        <Section variant={variant} labelledBy="a">
          x
        </Section>,
      );
      expect(html).toContain('data-band=""');
      expect(html).toContain("[[data-band]+&amp;]:mt-0");
    }
    expect(render(<Section labelledBy="a">x</Section>)).not.toContain(
      "data-band",
    );
  });

  it("line stays on the paper of the page under a Linie line", () => {
    const classes = classesOf(
      render(
        <Section variant="line" labelledBy="a">
          x
        </Section>,
      ),
    );

    expect(classes).toEqual(
      expect.arrayContaining(["border-t", "border-linie"]),
    );
    expect(classes.filter((name) => name.startsWith("bg-"))).toEqual([]);
  });

  it("can drop the space above for a section that sets its own", () => {
    expect(
      classesOf(
        render(
          <Section labelledBy="a" topSpace="none" className="pt-14">
            x
          </Section>,
        ),
      ),
    ).toEqual(["pt-14"]);
  });
});

describe("SectionHeading", () => {
  it("is an h2 with the id the section points at", () => {
    const html = render(
      <SectionHeading id="leistungen-titel" title="Was wir bauen" />,
    );

    expect(html).toContain('<h2 id="leistungen-titel"');
    expect(headingOf(html, "leistungen-titel")).toBe("Was wir bauen");
    expect(html).not.toContain("<p");
    expect(html).not.toContain("<a");
  });

  it("sets the title as an h2, or as the heading beside the 3D scene where the panel asks for it", () => {
    const plain = render(<SectionHeading id="a" title="Was wir bauen" />);
    expect(plain).toMatch(/<h2 id="a" class="text-h2"/);

    // Session 80: beside the scene an h2 in Big Shoulders is too high for
    // the panel of one window; scene-title is the size that fits it.
    const scene = render(
      <SectionHeading
        id="a"
        title="Vom Brett zum Schrank"
        titleClassName="scene-title"
      />,
    );
    expect(scene).toMatch(/<h2 id="a" class="scene-title"/);
    expect(scene).not.toContain("text-h2");
  });

  it("writes the title word by word, each in its mask, and still as one text", () => {
    const html = render(<SectionHeading id="a" title="Was wir bauen" />);

    expect(
      html.match(/<span class="word"><span style="--word:\d+">/g),
    ).toHaveLength(3);
    // A space between the words, outside the masks: the text reads and
    // breaks as written.
    expect(textOf(html)).toBe("Was wir bauen");
    expect(html).not.toContain("data-motion");
  });

  it("lets its lines rise from behind the mask only where a page asks for it", () => {
    const html = render(
      <SectionHeading
        id="a"
        title="Was wir bauen"
        intro="Alles entsteht bei uns."
        reveal
      />,
    );

    expect(tagWithId(html, "a")).toContain('data-motion="lines"');
    expect(html).toMatch(/<p data-motion="reveal"/);
  });

  it("stands on a dark band with the intro in Stein", () => {
    const html = render(
      <SectionHeading
        id="a"
        title="Titel"
        intro="Alles entsteht bei uns."
        dark
      />,
    );

    expect(html).toMatch(/<p class="[^"]*text-stein[^"]*">/);
    expect(html).not.toContain("text-schiefer");
  });

  it("shows the introduction in Schiefer under the title", () => {
    const html = render(
      <SectionHeading id="a" title="Titel" intro="Alles entsteht bei uns." />,
    );

    expect(html).toMatch(
      /<p class="[^"]*text-schiefer[^"]*">Alles entsteht bei uns\.<\/p>/,
    );
    expect(html.indexOf("Titel")).toBeLessThan(html.indexOf("Alles entsteht"));
  });

  it("puts the link beside the title from 896px, after it and with an arrow", () => {
    const html = render(
      <SectionHeading
        id="a"
        title="Ausgewählte Projekte"
        link={{ href: "#", label: "Alle Referenzen ansehen" }}
      />,
    );

    expect(html).toContain("min-[56rem]:grid-cols-[7fr_5fr]");
    expect(html.indexOf("Projekte")).toBeLessThan(
      html.indexOf("Alle Referenzen ansehen"),
    );
    expect(html).toMatch(
      /<a [^>]*><span class="link-line">Alle Referenzen ansehen<\/span><svg /,
    );
  });
});

describe("StepNumber", () => {
  it("is hidden from assistive technology, the list counts the steps", () => {
    expect(render(<StepNumber value={1} />)).toMatch(
      /^<span aria-hidden="true"/,
    );
  });

  it("is 32px by default and 44px with the number as a label", () => {
    expect(classesOf(render(<StepNumber value={1} />))).toEqual(
      expect.arrayContaining(["size-8", "text-xs", "rounded-full"]),
    );
    expect(classesOf(render(<StepNumber value={1} size={44} />))).toEqual(
      expect.arrayContaining(["size-11", "text-label"]),
    );
  });

  it("has three states: regular, active, muted", () => {
    expect(classesOf(render(<StepNumber value={1} />))).toEqual(
      expect.arrayContaining(["border", "border-tannengruen"]),
    );
    expect(classesOf(render(<StepNumber value={1} state="active" />))).toEqual(
      expect.arrayContaining(["bg-graphit", "text-papier"]),
    );
    expect(classesOf(render(<StepNumber value={1} state="muted" />))).toEqual(
      expect.arrayContaining(["border-linie", "text-schiefer"]),
    );
  });
});

describe("Words", () => {
  const masks = (html: string) =>
    [
      ...html.matchAll(
        /<span class="word"><span[^>]*>([^<]*)<\/span><\/span>/g,
      ),
    ].map(([, word]) => word);

  it("puts each word behind its own mask and keeps the spaces between them", () => {
    const html = render(<Words text="Vom Brett zum Schrank" />);

    expect(masks(html)).toEqual(["Vom", "Brett", "zum", "Schrank"]);
    expect(textOf(html)).toBe("Vom Brett zum Schrank");
  });

  it("keeps the two words around a no-break space in one mask, on one line", () => {
    // Review of session 75: \s also matched the no-break spaces, and the
    // plain space put back in their place let the line break there.
    const html = render(
      <Words text={"Seit 1989 in\u00a0Bayern, 30\u202fJahre"} />,
    );

    expect(masks(html)).toEqual([
      "Seit",
      "1989",
      "in\u00a0Bayern,",
      "30\u202fJahre",
    ]);
    expect(textOf(html)).toBe("Seit 1989 in\u00a0Bayern, 30\u202fJahre");
  });

  it("hides its masks from a screen reader, and the heading says the whole phrase", () => {
    // Decision 12, session 77: the masks are boxes of their own, and some
    // screen readers read such a heading word by word.
    const words = render(<Words text="Vom Brett zum Schrank" />);
    expect(words).toMatch(/^<span aria-hidden="true">/);

    const heading = render(<SectionHeading id="a" title="Was wir bauen" />);
    expect(heading).toMatch(/<h2 id="a"[^>]* aria-label="Was wir bauen"/);
    // The text on the page stays as it was: one phrase, read and copied.
    expect(headingOf(heading, "a")).toBe("Was wir bauen");
  });

  it("is named by its heading wherever it stands: no heading is left mute", () => {
    // Every source that sets <Words> in a heading gives it wordsLabel; a
    // heading of hidden words without it has no name at all.
    const files = readdirSync("src", { recursive: true, encoding: "utf8" })
      .filter((name) => name.endsWith(".tsx"))
      .map((name) => `src/${name.replaceAll("\\", "/")}`)
      .filter((path) => path !== "src/components/ui/Words.tsx");
    const setting = files.filter((path) =>
      readFileSync(path, "utf8").includes("<Words "),
    );
    expect(setting.length).toBeGreaterThan(5);
    for (const path of setting) {
      const code = readFileSync(path, "utf8");
      expect(
        code.split("<Words ").length,
        `${path}: one wordsLabel per <Words>`,
      ).toBe(code.split("wordsLabel(").length);
    }
  });
});

describe("SlashWords", () => {
  const NOWRAP = '<span class="whitespace-nowrap">';

  it("keeps the slash word of a job title on one line", () => {
    expect(render(<SlashWords>Schreiner (m/w/d)</SlashWords>)).toBe(
      `Schreiner ${NOWRAP}(m/w/d)</span>`,
    );
    expect(
      render(<SlashWords>Monteur für Möbel und Küchen (m/w/d)</SlashWords>),
    ).toBe(`Monteur für Möbel und Küchen ${NOWRAP}(m/w/d)</span>`);
    expect(render(<SlashWords>Joiner (m/f/d), full time</SlashWords>)).toBe(
      `Joiner ${NOWRAP}(m/f/d),</span> full time`,
    );
  });

  it("leaves the text as it is: nothing added, nothing taken away", () => {
    const text = (html: string) => html.replace(/<[^>]+>/g, "");
    for (const title of [
      "Schreiner (m/w/d)",
      "Ausbildung zum Schreiner (m/w/d)",
      "A/B und C/D",
    ]) {
      expect(text(render(<SlashWords>{title}</SlashWords>))).toBe(title);
    }
  });

  it("does not touch a text without one, or a slash with spaces around it", () => {
    expect(render(<SlashWords>Küche</SlashWords>)).toBe("Küche");
    expect(render(<SlashWords>Schnuppertag / Praktikum</SlashWords>)).toBe(
      "Schnuppertag / Praktikum",
    );
  });

  it("lets a long word break: an address would push a phone's page wide", () => {
    expect(
      render(<SlashWords>tannrieder.example/karriere/schreiner</SlashWords>),
    ).toBe("tannrieder.example/karriere/schreiner");
  });
});

describe("icons", () => {
  const icons = {
    PhoneIcon,
    MenuIcon,
    CloseIcon,
    ArrowRightIcon,
    ErrorIcon,
  };

  it.each(Object.entries(icons))(
    "%s: 2px line in the text color, hidden from assistive technology",
    (_name, Icon) => {
      const html = render(<Icon />);

      expect(html).toContain('stroke-width="2"');
      expect(html).toContain('stroke="currentColor"');
      expect(html).toContain('aria-hidden="true"');
      expect(html).toContain('width="20"');
    },
  );

  it("takes a size", () => {
    expect(render(<ArrowRightIcon size={22} />)).toMatch(
      /width="22" height="22"/,
    );
  });
});

describe("ui components use the tokens only", () => {
  const dir = "src/components/ui";
  const files = readdirSync(dir).filter((name) => name.endsWith(".tsx"));

  it.each(files)("%s has no color values of its own", (name) => {
    const source = readFileSync(`${dir}/${name}`, "utf8");

    expect(source).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(source).not.toMatch(/\b(?:rgb|hsl)a?\(/);
  });
});

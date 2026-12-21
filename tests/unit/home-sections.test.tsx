import { existsSync, readFileSync } from "node:fs";
import type { ComponentProps, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { AboutTeaser } from "@/components/home/AboutTeaser";
import { Contact } from "@/components/home/Contact";
import { Hero } from "@/components/home/Hero";
import { Jobs } from "@/components/home/Jobs";
import { Process } from "@/components/home/Process";
import { Projects } from "@/components/home/Projects";
import { Services } from "@/components/home/Services";
import { Statement } from "@/components/home/Statement";
import { Testimonials } from "@/components/home/Testimonials";
import type { SceneLabels } from "@/components/wardrobe/SceneCaptions";
import { WardrobePicture } from "@/components/wardrobe/WardrobePicture";
import { WardrobeSection } from "@/components/wardrobe/WardrobeSection";
import { WardrobeStill } from "@/components/wardrobe/WardrobeStill";
import type {
  CompanyData,
  FeaturedProject,
  HomeContent,
  JobListItem,
  ServiceCard,
  TestimonialItem,
} from "@/lib/content";
import { measureTitle, WORD_SPACE } from "@/lib/display-type";
import { sceneStep } from "@/lib/text";
import type { VisualMotif } from "@/lib/visuals";
import de from "../../messages/de.json";
import en from "../../messages/en.json";
import {
  classesOf,
  foreignImagesOf,
  render,
  tagWithId,
} from "./support/render";

/* next-intl's Link needs a Next.js request: here it is a plain <a>. */
vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
    ...rest
  }: Omit<ComponentProps<"a">, "href"> & {
    href: string | { pathname: string; params?: Record<string, string> };
    children: ReactNode;
  }) => (
    <a
      href={
        typeof href === "string"
          ? href
          : href.pathname.replace(
              /\[(\w+)\]/g,
              (_, key: string) => href.params?.[key] ?? "",
            )
      }
      {...rest}
    >
      {children}
    </a>
  ),
}));

/* The masters are imported as files, which only the Next.js build reads. */
vi.mock("@/lib/photo-files", () => ({
  photoFile: (photo: { file: string; width: number; height: number }) => ({
    src: `/_next/static/media/${photo.file}`,
    width: photo.width,
    height: photo.height,
  }),
}));
vi.mock("@/components/wardrobe/scene-frames", () => ({
  SCENE_FRAMES: {
    first: {
      wide: { src: "/_next/static/media/wide.png", width: 1600, height: 1200 },
      tall: { src: "/_next/static/media/tall.png", width: 780, height: 1100 },
    },
    last: {
      wide: {
        src: "/_next/static/media/last-frame-wide.png",
        width: 1600,
        height: 1200,
      },
      tall: {
        src: "/_next/static/media/last-frame-tall.png",
        width: 780,
        height: 1100,
      },
    },
  },
}));

/*
 * The sections with data in the shape src/lib/content.ts reads from
 * Payload; the texts are those of seed/data.ts.
 */

const count = (html: string, pattern: RegExp): number =>
  html.match(pattern)?.length ?? 0;

/** The numbers of the photographs in the markup, in order (ui/Photo). */
const photos = (html: string): number[] =>
  [...html.matchAll(/data-photo="(\d+)"/g)].map((match) => Number(match[1]));

/** The <img> tags of the markup. */
const images = (html: string): string[] => html.match(/<img [^>]*>/g) ?? [];

/** The text of the markup, without its tags. */
const textOf = (html: string): string => html.replace(/<[^>]*>/g, "");

const altOf = (tag: string): string => tag.match(/alt="([^"]*)"/)?.[1] ?? "";

const hero: HomeContent["hero"] = {
  title: "Möbel nach Maß aus unserer Werkstatt in Wendelfing",
  text: "Küchen, Einbauschränke, Türen und Innenausbau – geplant, gebaut und montiert von unserem Team.",
  facts: [
    { id: "a", highlight: "Meisterbetrieb", text: "seit 1989" },
    { id: "b", highlight: "Neun Leute", text: "in der eigenen Werkstatt" },
    { id: "c", highlight: "Montage", text: "im Umkreis von 40 km" },
  ],
};

const services: ServiceCard[] = (
  [
    ["kuechen", "Küchen", "kueche"],
    ["schraenke-und-moebel", "Schränke & Möbel", "schrank"],
    ["tueren", "Türen", "tuer"],
    ["innenausbau", "Innenausbau", "ausbau"],
  ] as const
).map(([slug, title, visual], index) => ({
  id: index + 1,
  slug,
  title,
  summary: `${title}: eine Zeile.`,
  visual,
}));

const CAPTIONS = [
  "Zuschnitt: Jedes Teil wird in unserer Werkstatt millimetergenau zugeschnitten.",
  "Korpus: Seiten, Boden und Deckel werden verleimt und verschraubt.",
  "Innenleben: Rückwand, Fachböden und Kleiderstange kommen hinein.",
  "Fronten: Die Türen werden eingepasst und ausgerichtet.",
  "Montage: Wir bauen bei Ihnen ein – sauber und pünktlich.",
  "Fertig. Vom Aufmaß bis zur Montage in 8–10 Wochen.",
];
/** The button of the last step, as in the admin panel. */
const BUTTON = "Projekt anfragen";
const PICTURE = <WardrobePicture />;
/** The last frame, the finished wardrobe: the still picture (decision 12). */
const STILL = <WardrobePicture frame="last" />;
/** The texts of the scene, as the page hands them over from messages. */
const labels = (messages: typeof de | typeof en): SceneLabels => ({
  title: messages.HomePage.sceneTitle,
  intro: messages.HomePage.sceneIntro,
  skip: messages.HomePage.skipAnimation,
  position: CAPTIONS.map((_, index) =>
    messages.HomePage.sceneStep
      .replace("{current}", String(index + 1))
      .replace("{total}", String(CAPTIONS.length)),
  ),
});
const LABELS = labels(de);

const sceneSteps = CAPTIONS.map((caption, index) => ({
  id: String(index),
  ...sceneStep(caption),
}));

const project = (
  id: number,
  slug: string,
  title: string,
  objectType: string,
  year: number,
  duration: string,
  visual: VisualMotif,
): FeaturedProject => ({
  id,
  slug,
  title,
  objectType,
  year,
  duration,
  visual,
});

const featuredProjects = [
  project(
    1,
    "wohnkueche-in-eiche",
    "Wohnküche in Eiche",
    "Einfamilienhaus",
    2025,
    "9 Wochen",
    "kueche",
  ),
  project(
    2,
    "einbauschrank-unter-der-dachschraege",
    "Einbauschrank unter der Dachschräge",
    "Dachgeschosswohnung",
    2025,
    "6 Wochen",
    "dachschraege",
  ),
  project(
    3,
    "innentueren-fuer-einen-altbau",
    "Innentüren für einen Altbau",
    "Altbau",
    2024,
    "8 Wochen",
    "tuer",
  ),
];

const processSteps = [
  "Aufmaß vor Ort",
  "Entwurf und Angebot",
  "Fertigung in der Werkstatt",
  "Montage",
].map((title, index) => ({ id: String(index), title, text: `${title}.` }));

const job = (id: number, slug: string, title: string): JobListItem => ({
  id,
  slug,
  title,
  employmentType: "full_time",
  start: "ab sofort",
  hours: "Mo–Do 7:00–16:30, Fr 7:00–12:00",
  pay: { text: null, salary: { min: 19, max: 23, unit: "hour" } },
});

const jobs = [
  job(1, "schreiner", "Schreiner (m/w/d)"),
  job(2, "monteur", "Monteur für Möbel und Küchen (m/w/d)"),
  {
    ...job(3, "ausbildung-schreiner", "Ausbildung zum Schreiner (m/w/d)"),
    employmentType: "apprenticeship" as const,
    start: "September 2027",
    pay: {
      text: "1. Jahr 900 €, 2. Jahr 1.000 €, 3. Jahr 1.100 € im Monat",
      salary: null,
    },
  },
];

const testimonials: TestimonialItem[] = [
  {
    id: 1,
    quote: "Die Küche passt auf den Zentimeter.",
    author: "Familie K., Einfamilienhaus",
  },
  {
    id: 2,
    quote: "Jetzt ist es das ordentlichste Zimmer.",
    author: "Sabine M., Dachgeschosswohnung",
  },
  {
    id: 3,
    quote: "Alle schließen sauber.",
    author: "Thomas und Eva R., Altbau",
  },
];

const company: CompanyData = {
  name: "Schreinerei Tannrieder",
  logoWord: "Tannrieder",
  owner: "Johannes Tannrieder",
  street: "Werkstattweg 4",
  postalCode: "85999",
  city: "Wendelfing",
  phone: "089 99998 412",
  email: "info@tannrieder.example",
};

const openingHours = [
  { id: "a", days: "Mo–Do", hours: "7:00–16:30" },
  { id: "b", days: "Fr", hours: "7:00–12:00" },
];

const serviceArea = [
  "Wir arbeiten im Umkreis von etwa 40 km um Wendelfing. Aufmaß, Fertigung und Montage machen wir mit unserem eigenen Team.",
];

/** React puts the hint to fetch the first photo ahead of the markup. */
const withoutPreload = (html: string): string =>
  html.replace(/^(<link [^>]*>)+/, "");

describe("Hero", () => {
  const whole = render(<Hero {...hero} />);
  const html = withoutPreload(whole);

  it("names the section by the h1, with the id of the mockup", () => {
    expect(html).toMatch(/^<section aria-labelledby="hero-titel"/);
    expect(tagWithId(html, "hero-titel")).toMatch(/^<h1 /);
    expect(textOf(html)).toContain(hero.title);
  });

  it("lies under the header: a dark field with paper text and a light focus ring", () => {
    expect(html).toMatch(/^<section [^>]*class="-mt-\(--header-height\)"/);
    const field = html.match(/<div class="hero-field [^"]*"/)?.[0] ?? "";

    expect(field).toContain("bg-nacht");
    expect(field).toContain("text-papier");
    expect(field).toContain("focus-ring-light");
  });

  it("has the two links, request first and jobs second", () => {
    const links = [...html.matchAll(/<a href="([^"]*)"/g)].map((m) => m[1]);

    expect(links).toEqual(["/anfrage", "/karriere"]);
    expect(textOf(html)).toContain(de.HomePage.requestCta);
    expect(textOf(html)).toContain(de.HomePage.jobsCta);
  });

  it("shows photo 1 with its alt text from messages", () => {
    expect(photos(html)).toEqual([1]);
    expect(images(html)).toHaveLength(1);
    expect(altOf(images(html)[0] ?? "")).toBe(de.Photos["01"]);
    expect(altOf(images(render(<Hero {...hero} />, "en"))[0] ?? "")).toBe(
      en.Photos["01"],
    );
  });

  it("loads its photo first: the largest thing on the first screen, never lazily", () => {
    const [photo] = images(html);

    expect(photo).toContain('fetchPriority="high"');
    expect(whole).toMatch(/^<link rel="preload" as="image" /);
    expect(photo).toContain('loading="eager"');
    expect(photo).toContain('decoding="async"');
    expect(photo).toContain('sizes="(min-width: 64rem) 66vw, 100vw"');
  });

  it("shows the title from the first frame, word by word behind masks", () => {
    expect(tagWithId(html, "hero-titel")).toContain(
      'data-motion="enter-words"',
    );
    expect(count(html, /<span class="word word-end"/g)).toBe(
      hero.title.split(" ").length,
    );
  });

  it("gives each word of the title its width, so a late font moves nothing", () => {
    // Decision 16: the words keep the widths of Big Shoulders whatever
    // font draws them (Words `sized`, src/lib/display-type.ts).
    const measure = measureTitle(hero.title);
    expect(measure).not.toBeNull();
    expect(html).toContain(
      `<span aria-hidden="true" class="words-sized" style="--space:${WORD_SPACE}">`,
    );
    const widths = [
      ...html.matchAll(/<span class="word word-end" style="--em:([\d.]+)">/g),
    ].map((match) => Number(match[1]));
    expect(widths).toEqual(measure?.words.map((parts) => parts[0]?.em));
    // The space stays in the text, between the words, without a width.
    expect(count(html, /<span class="word-space"> <\/span>/g)).toBe(
      widths.length - 1,
    );
    // The display size with its close lines: the only umlaut of the title
    // is in its first word.
    expect(classesOf(tagWithId(html, "hero-titel"))).toEqual([
      "text-display",
      "lg:max-w-[7.5em]",
    ]);
  });

  it("lists the facts with the first words in the serif italic", () => {
    expect(count(html, /<li>/g)).toBe(3);
    expect(html).toMatch(
      /<strong class="serif-italic[^"]*">Meisterbetrieb<\/strong> seit 1989/,
    );
  });

  it("leaves the line of facts out when there are none", () => {
    const none = withoutPreload(render(<Hero {...hero} facts={[]} />));

    expect(none).not.toContain("<ul");
    expect(none).not.toContain("<li");
  });
});

describe("Statement", () => {
  const html = render(<Statement />);

  it("is a named section without a heading of its own", () => {
    expect(html).toContain(
      `<section aria-label="${de.HomePage.statementLabel}"`,
    );
    expect(html).not.toMatch(/<h[1-6]/);
  });

  it("sets the marked words in the serif italic, the second of its two places", () => {
    expect(html).toContain(
      'Alles entsteht <em class="serif-italic">in unserer Werkstatt</em> und wird',
    );
    expect(render(<Statement />, "en")).toContain(
      '<em class="serif-italic">in our own workshop</em>',
    );
  });

  it("links to the about page", () => {
    expect(html).toContain('href="/ueber-uns"');
  });
});

describe("the serif italic", () => {
  it("stands in two places only: the statement and the first words of the facts", () => {
    const users = ["Hero", "Statement"];
    const others = [
      "AboutTeaser",
      "Contact",
      "Jobs",
      "Process",
      "Projects",
      "Services",
      "Testimonials",
    ];
    const sourceOf = (name: string) =>
      readFileSync(`src/components/home/${name}.tsx`, "utf8");

    for (const name of users) {
      expect(sourceOf(name), name).toContain("serif-italic");
    }
    for (const name of others) {
      expect(sourceOf(name), name).not.toContain("serif-italic");
      expect(sourceOf(name), name).not.toContain("font-serif");
    }
  });
});

describe("Services", () => {
  const html = render(<Services services={services} />);

  it("has the heading from messages", () => {
    expect(html).toContain('aria-labelledby="leistungen-titel"');
    expect(tagWithId(html, "leistungen-titel")).toMatch(/^<h2 /);
    expect(textOf(html)).toContain(de.HomePage.servicesTitle);
  });

  it("shows a card per service, each a link with its photo, an h3 and a line", () => {
    const cards = html.match(/<li [^>]*>.*?<\/li>/g) ?? [];

    expect(cards).toHaveLength(4);
    expect(cards[0]).toContain('<a href="/leistungen/kuechen"');
    expect(cards[0]).toMatch(/<h3 [^>]*>.*?Küchen.*?<\/h3>/);
    expect(cards[0]).toContain("Küchen: eine Zeile.");
    for (const card of cards) {
      expect(count(card, /<a /g)).toBe(1);
      expect(count(card, /<img /g)).toBe(1);
    }
  });

  it("takes the photos of the services from the registry, each with its alt text", () => {
    expect(photos(html)).toEqual([4, 5, 6, 7]);
    expect(images(html).map(altOf)).toEqual([
      de.Photos["04"],
      de.Photos["05"],
      de.Photos["06"],
      de.Photos["07"],
    ]);
  });

  it("fetches the photos lazily and decodes them off the main thread", () => {
    for (const photo of images(html)) {
      expect(photo).toContain('loading="lazy"');
      expect(photo).toContain('decoding="async"');
      expect(photo).not.toContain("fetchPriority");
    }
  });

  it("opens each card once, the text following the photo", () => {
    expect(count(html, /<li data-motion="open"/g)).toBe(4);
    expect(count(html, /data-follows=""/g)).toBe(4);
  });

  it("speaks English on /en", () => {
    const english = render(<Services services={services} />, "en");

    expect(textOf(english)).toContain("What we build");
    expect(images(english).map(altOf)[0]).toBe(en.Photos["04"]);
  });
});

describe("WardrobePicture", () => {
  const html = render(PICTURE);

  it("is a frame of the scene itself, one file for a wide frame and one for a narrow one", () => {
    expect(foreignImagesOf(html)).toEqual([]);
    expect(images(html)).toHaveLength(2);
    expect(images(html)[0]).toContain("wide.png");
    expect(images(html)[0]).toContain('class="scene-picture-wide"');
    expect(images(html)[1]).toContain("tall.png");
    expect(images(html)[1]).toContain('class="scene-picture-tall"');
  });

  it("says what it shows, from messages, and loads lazily", () => {
    for (const image of images(html)) {
      expect(altOf(image)).toBe(de.HomePage.sceneImageAlt);
      expect(image).toContain('loading="lazy"');
      expect(image).toContain('decoding="async"');
    }
  });

  it("speaks English on /en", () => {
    expect(altOf(images(render(PICTURE, "en"))[0] ?? "")).toBe(
      en.HomePage.sceneImageAlt,
    );
  });

  it("shows the finished wardrobe as the last frame, in two shapes too", () => {
    // Decision 12: the still picture is the scene's last frame.
    const last = render(STILL);
    expect(images(last)).toHaveLength(2);
    expect(images(last)[0]).toContain("last-frame-wide");
    expect(images(last)[1]).toContain("last-frame-tall");
    for (const image of images(last)) {
      expect(altOf(image)).toBe(de.HomePage.sceneStillAlt);
    }
    expect(altOf(images(render(STILL, "en"))[0] ?? "")).toBe(
      en.HomePage.sceneStillAlt,
    );
  });
});

describe("WardrobeStill", () => {
  const html = render(
    <WardrobeStill
      picture={PICTURE}
      steps={sceneSteps}
      buttonLabel={BUTTON}
      labels={LABELS}
      activeStep={3}
    />,
  );

  it("starts with the link that skips the animation, to the projects", () => {
    expect(html).toContain('href="#projekte"');
    expect(html).toContain("Animation überspringen");
    expect(html.indexOf("Animation überspringen")).toBeLessThan(
      html.indexOf("<h2"),
    );
  });

  it("has the heading of the scene's panel, in its size", () => {
    expect(html).toMatch(/<h2 id="szene-titel" class="scene-title"/);
  });

  it("shows the frame of the scene in the scene's frame and the intro from messages", () => {
    expect(html).toContain(`>${render(PICTURE)}</div>`);
    expect(count(html, /data-scene-picture/g)).toBe(1);
    expect(html).toContain(de.HomePage.sceneIntro);
  });

  it("shows each caption as a number, the step's name and its text", () => {
    expect(count(html, /<li /g)).toBe(6);
    expect(html).toMatch(
      />01<\/span><p class="text-label">Zuschnitt<\/p><p class="[^"]*text-small[^"]*">Jedes Teil/,
    );
    expect(html).toMatch(
      />06<\/span><p class="text-label">Fertig<\/p><p class="[^"]*text-small[^"]*">Vom Aufmaß/,
    );
    expect(html).not.toContain("Zuschnitt:");
  });

  it("marks only the active step", () => {
    expect(count(html, /aria-current="step"/g)).toBe(1);
    expect(html).toMatch(/aria-current="step"[^>]*>.*?Innenleben/);
    expect(count(html, /<li [^>]*text-graphit/g)).toBe(1);

    const first = render(
      <WardrobeStill
        picture={PICTURE}
        steps={sceneSteps}
        buttonLabel={BUTTON}
        labels={LABELS}
        activeStep={1}
      />,
    );
    expect(first).toMatch(/aria-current="step"[^>]*>.*?Zuschnitt/);
  });

  it("marks no step as the fallback of the scene", () => {
    const fallback = render(
      <WardrobeStill
        picture={PICTURE}
        steps={sceneSteps}
        buttonLabel={BUTTON}
        labels={LABELS}
      />,
    );

    expect(fallback).not.toContain("aria-current");
    expect(count(fallback, /<li /g)).toBe(6);
  });

  it("ends with the button to the request form, always in view", () => {
    const button = html.match(/<a href="\/anfrage"[^>]*>(.*?)<\/a>/);

    expect(textOf(button?.[0] ?? "")).toBe(BUTTON);
    expect(button?.[0]).not.toContain("invisible");
    expect(html.indexOf('href="/anfrage"')).toBeGreaterThan(
      html.indexOf("</ol>"),
    );
  });

  it("shows only the text of a caption without a name", () => {
    const plain = render(
      <WardrobeStill
        picture={PICTURE}
        steps={[{ id: "x", ...sceneStep("Ohne Namen davor") }]}
        buttonLabel={BUTTON}
        labels={LABELS}
        activeStep={1}
      />,
    );

    expect(plain).toMatch(
      /<\/span><p class="[^"]*text-small[^"]*">Ohne Namen davor<\/p>/,
    );
  });

  it("names the section by the h2, by another id where asked", () => {
    expect(html).toContain('aria-labelledby="szene-titel"');
    expect(tagWithId(html, "szene-titel")).toMatch(/^<h2 /);

    const other = render(
      <WardrobeStill
        picture={PICTURE}
        steps={sceneSteps}
        buttonLabel={BUTTON}
        labels={LABELS}
        headingId="szene-titel-bild"
      />,
    );
    expect(other).toContain('aria-labelledby="szene-titel-bild"');
    expect(tagWithId(other, "szene-titel-bild")).toMatch(/^<h2 /);
    expect(other).not.toContain('id="szene-titel"');
  });
});

describe("WardrobeSection", () => {
  // The server's markup: the still picture for browsers without
  // JavaScript, then the panel with the picture in place of the scene.
  const html = render(
    <WardrobeSection
      picture={PICTURE}
      still={STILL}
      steps={sceneSteps}
      buttonLabel={BUTTON}
      labels={LABELS}
    />,
  );
  const closing = "</noscript>";
  const fallback = html.slice(0, html.indexOf(closing) + closing.length);
  const panel = html.slice(fallback.length);

  it("starts with the link that skips the animation, to the projects", () => {
    expect(panel).toContain('href="#projekte"');
    expect(panel.indexOf("Animation überspringen")).toBeLessThan(
      panel.indexOf("<h2"),
    );
  });

  it("names the section by the h2 and has the intro from messages", () => {
    expect(panel).toMatch(/^<section [^>]*aria-labelledby="szene-titel"/);
    expect(tagWithId(panel, "szene-titel")).toMatch(/^<h2 /);
    expect(panel).toContain(de.HomePage.sceneIntro);
  });

  it("takes its texts as props: no messages travel to the browser for it", () => {
    for (const file of [
      "WardrobeSection.tsx",
      "WardrobeStill.tsx",
      "SceneCaptions.tsx",
    ]) {
      const source = readFileSync(`src/components/wardrobe/${file}`, "utf8");

      expect(source, file).not.toContain("useTranslations");
    }
  });

  it("shows the frame of the scene until the scene is there, and no canvas yet", () => {
    // Over the whole frame of the scene, where the canvas comes later.
    expect(panel).toContain(
      `<div data-scene-picture="true" class="absolute inset-0">${render(PICTURE)}</div>`,
    );
    expect(count(panel, /data-scene-frame/g)).toBe(1);
    expect(html).not.toContain("<canvas");
  });

  it("shows the current step on the dimension line under the scene, for the eye only", () => {
    const scale =
      panel.match(
        /<div aria-hidden="true"[^>]*>.*?scene-scale.*?<\/div>/,
      )?.[0] ?? "";

    expect(scale).toContain(">01<");
    expect(scale).toContain("Schritt 1 von 6");
    expect(scale).toMatch(/--parts:\s*6/);
  });

  it("lists all six captions and marks the first step", () => {
    expect(panel).toMatch(/<ol [^>]*>(<li [^>]*>.*?<\/li>){6}<\/ol>/);
    expect(count(panel, /aria-current="step"/g)).toBe(1);
    expect(panel).toMatch(/aria-current="step"[^>]*>.*?Zuschnitt/);
  });

  it("keeps the other captions for screen readers on a phone", () => {
    const hidden = panel.match(/<li [^>]*max-md:sr-only[^>]*>/g) ?? [];

    expect(hidden).toHaveLength(5);
    expect(hidden.join("")).not.toContain("aria-current");
  });

  it("shows the other steps by their name only on a low screen, their text for screen readers", () => {
    const items = panel.match(/<li [^>]*>.*?<\/li>/g) ?? [];
    const lowText = (item: string) =>
      /<p class="[^"]*\blow-screen:sr-only\b[^"]*">/.test(item);

    expect(items).toHaveLength(6);
    expect(items.map(lowText)).toEqual([false, true, true, true, true, true]);
  });

  it("keeps the button to the request form hidden until the wardrobe is finished", () => {
    const button = panel.match(/<a href="\/anfrage"[^>]*>(.*?)<\/a>/);

    expect(textOf(button?.[0] ?? "")).toBe(BUTTON);
    expect(button?.[0]).toMatch(/class="[^"]*\binvisible\b/);
    // After the captions, so a screen reader comes to it last.
    expect(panel.indexOf('href="/anfrage"')).toBeGreaterThan(
      panel.indexOf("</ol>"),
    );
  });

  it("has the still picture for browsers without JavaScript and hides the panel there", () => {
    expect(fallback).toMatch(/^<noscript><section [^>]*>/);
    expect(count(fallback, /<li /g)).toBe(6);
    expect(fallback).not.toContain("aria-current");
    expect(fallback).toContain('href="#projekte"');
    expect(count(fallback, /data-scene-picture/g)).toBe(1);
    // The finished wardrobe, not the stack of parts (decision 12).
    expect(fallback).toContain(`alt="${de.HomePage.sceneStillAlt}"`);
    expect(fallback).not.toContain(de.HomePage.sceneImageAlt);
    expect(panel).toContain(`alt="${de.HomePage.sceneImageAlt}"`);
    expect(textOf(fallback)).toContain("Projekt anfragen");
    expect(fallback).toContain('aria-labelledby="szene-titel-bild"');
    expect(panel).toMatch(/^<section [^>]*class="[^"]*\bnoscript:hidden\b/);
    // One heading id each: the page never has two "szene-titel".
    expect(count(html, /id="szene-titel"/g)).toBe(1);
  });

  it("speaks English on /en", () => {
    const english = render(
      <WardrobeSection
        picture={PICTURE}
        still={STILL}
        steps={sceneSteps}
        buttonLabel="Request a project"
        labels={labels(en)}
      />,
      "en",
    );

    expect(english).toContain("Skip animation");
    expect(textOf(english)).toContain(en.HomePage.sceneTitle);
    expect(english).toContain("Step 1 of 6");
    expect(textOf(english)).toContain("Request a project");
  });
});

describe("Projects", () => {
  const html = render(<Projects projects={featuredProjects} />);

  it("is the target of the skip link and names itself by the h2", () => {
    expect(html).toMatch(/^<section id="projekte"/);
    expect(html).toContain('aria-labelledby="projekte-titel"');
    expect(tagWithId(html, "projekte-titel")).toMatch(/^<h2 /);
    expect(textOf(html)).toContain(de.HomePage.projectsTitle);
  });

  it("links to all projects", () => {
    expect(html).toMatch(
      /<a href="\/referenzen"[^>]*>.*?Alle Referenzen ansehen/,
    );
  });

  it("is a composition, not a row: a wide card, an upright one a step lower, a wide one moved in", () => {
    const cards = html.match(/<a href="\/referenzen\/[^"]+"[^>]*>/g) ?? [];

    expect(cards).toHaveLength(3);
    expect(cards[0]).toContain("md:col-span-7");
    expect(cards[1]).toContain("md:col-span-4");
    expect(cards[1]).toContain("md:mt-28");
    expect(cards[2]).toContain("md:col-span-6");
    expect(cards[2]).toContain("md:col-start-3");
  });

  it("takes the photos of the projects from the registry, the upright one beside the first", () => {
    // Kitchen (8, wide), door (11, upright), wardrobe under the slope (9, wide).
    expect(photos(html)).toEqual([8, 11, 9]);
    expect(images(html).map(altOf)).toEqual([
      de.Photos["08"],
      de.Photos["11"],
      de.Photos["09"],
    ]);
    const frames = html.match(/<span [^>]*data-photo="\d+"[^>]*>/g) ?? [];
    expect(frames[0]).toContain("aspect-3/2");
    expect(frames[1]).toContain("aspect-4/5");
  });

  it("makes each card one link with an h3 and opens it once", () => {
    const cards =
      html.match(/<a href="\/referenzen\/[^"]+"[^>]*>.*?<\/a>/g) ?? [];

    expect(cards).toHaveLength(3);
    for (const card of cards) {
      expect(card).toContain('data-motion="open"');
      expect(count(card, /<h3 /g)).toBe(1);
      expect(count(card, /<img /g)).toBe(1);
    }
  });

  it("writes the facts with the duration over a dimension line", () => {
    expect(html).toContain("Einfamilienhaus, 2025, 9 Wochen");
    expect(html).toContain("Altbau, 2024, 8 Wochen");
    expect(count(html, /mass-line/g)).toBe(3);
  });

  it("keeps the section, the skip link's target, without projects", () => {
    const none = render(<Projects projects={[]} />);

    expect(none).toMatch(/^<section id="projekte"/);
    expect(none).not.toContain('href="/referenzen/');
    expect(photos(none)).toEqual([]);
  });
});

describe("Process", () => {
  const html = render(
    <Process steps={processSteps} note={de.HomePage.processNote} />,
  );

  it("is the dark band of the workshop, named by the h2 from messages", () => {
    const section = html.match(/^<section [^>]*>/)?.[0] ?? "";

    expect(section).toContain('aria-labelledby="ablauf-titel"');
    expect(section).toContain("bg-nacht");
    expect(section).toContain("text-papier");
    expect(section).toContain("focus-ring-light");
    expect(tagWithId(html, "ablauf-titel")).toMatch(/^<h2 /);
    expect(textOf(html)).toContain(de.Process.title);
  });

  it("shows the wall of tools across the window, on a dark ground", () => {
    expect(photos(html)).toEqual([18]);
    expect(altOf(images(html)[0] ?? "")).toBe(de.Photos["18"]);
    // From md the margin of the page beside it holds the mark (decision 15).
    expect(images(html)[0]).toContain('sizes="(min-width: 48rem) 96vw, 100vw"');
    expect(html).toMatch(/data-motion="open"[^>]*data-photo="18"/);
  });

  it("has GEBAUT IN WENDELFING upright along the photo, under a thin line, from md, standing still", () => {
    // Decision 15 (session 79): a line of text in the margin beside the
    // photo, read from the bottom up, no word on the photo; the text from
    // the messages, the capitals from the CSS.
    const mark = html.match(/<div data-process-mark=""[^>]*>/)?.[0] ?? "";
    expect(classesOf(mark)).toContain("max-md:hidden");
    expect(html).toMatch(
      /<span aria-hidden="true" class="w-px flex-1 bg-feldrand-nacht"><\/span><p class="[^"]*text-upright[^"]*uppercase[^"]*">Gebaut in Wendelfing<\/p>/,
    );
    expect(html.indexOf("data-process-mark")).toBeLessThan(
      html.indexOf('data-photo="18"'),
    );
    expect(mark).not.toContain("data-motion");
    expect(en.Process.mark).toBe("Built in Wendelfing");
    const css = readFileSync("src/app/(frontend)/globals.css", "utf8");
    expect(css).toMatch(
      /@utility text-upright \{\s*writing-mode: vertical-rl;\s*rotate: 180deg;\s*\}/,
    );
  });

  it("lists four steps, each a number with a dimension line, an h3 and a text", () => {
    expect(count(html, /<li>/g)).toBe(4);
    expect(html).toMatch(/>01<\/span><span [^>]*mass-line/);
    expect(html).toMatch(/<h3 class="text-h3">Aufmaß vor Ort<\/h3>/);
    expect(html).toContain("Montage.");
  });

  it("says how long it takes and ends with the request button", () => {
    expect(html).toContain(de.HomePage.processNote);
    expect(html.indexOf('href="/anfrage"')).toBeGreaterThan(
      html.indexOf("</ol>"),
    );
  });
});

describe("Jobs", () => {
  const html = render(
    <Jobs
      title="Wir suchen Verstärkung"
      paragraphs={["Für Werkstatt und Montage suchen wir Verstärkung."]}
      jobs={jobs}
    />,
  );

  it("names itself by the h2 from Payload and puts the photo before the text", () => {
    expect(html).toContain('aria-labelledby="jobs-titel"');
    expect(tagWithId(html, "jobs-titel")).toMatch(/^<h2 /);
    expect(textOf(html)).toContain("Wir suchen Verstärkung");
    expect(html.indexOf("data-photo")).toBeLessThan(html.indexOf("<h2"));
  });

  it("shows photo 3 with its alt text, opening once", () => {
    expect(photos(html)).toEqual([3]);
    expect(altOf(images(html)[0] ?? "")).toBe(de.Photos["03"]);
    expect(html).toMatch(/data-motion="open"[^>]*data-photo="3"/);
  });

  it("lists the open positions as links with type, start and pay", () => {
    const items = html.match(/<li [^>]*>.*?<\/li>/g) ?? [];

    expect(items).toHaveLength(3);
    expect(items[0]).toContain('<a href="/karriere/schreiner"');
    expect(textOf(items[0] ?? "")).toContain("Schreiner (m/w/d)");
    expect(textOf(items[0] ?? "")).toContain("Vollzeit");
    expect(textOf(items[0] ?? "")).toContain("ab sofort");
    expect(textOf(items[2] ?? "")).toContain("Ausbildung");
    expect(textOf(items[2] ?? "")).toContain("1. Jahr 900 €");
  });

  it('keeps "(m/w/d)" of each title on one line', () => {
    expect(
      count(html, /<span class="whitespace-nowrap">\(m\/w\/d\)<\/span>/g),
    ).toBe(3);
  });

  it("has the two buttons, the main one first", () => {
    const first = html.indexOf(de.HomePage.openJobsCta);
    const second = html.indexOf(de.HomePage.trialDayCta);

    expect(first).toBeGreaterThan(-1);
    expect(second).toBeGreaterThan(first);
  });

  it("keeps the buttons and drops the list without open positions", () => {
    const none = render(<Jobs title="Karriere" paragraphs={[]} jobs={[]} />);

    expect(none).not.toContain("<ul");
    expect(textOf(none)).toContain("Offene Stellen ansehen");
  });
});

describe("AboutTeaser", () => {
  const html = render(
    <AboutTeaser
      title="Familienbetrieb seit 1989"
      paragraphs={[
        "Georg Tannrieder hat die Werkstatt 1989 in Wendelfing gegründet.",
        "Wir arbeiten im Umkreis von etwa 40 km.",
      ]}
    />,
  );

  it("names itself by the h2 from Payload and shows both paragraphs", () => {
    expect(html).toContain('aria-labelledby="familie-titel"');
    expect(tagWithId(html, "familie-titel")).toMatch(/^<h2 /);
    expect(textOf(html)).toContain("Familienbetrieb seit 1989");
    expect(html).toContain("Georg Tannrieder hat die Werkstatt 1989");
    expect(html).toContain("Wir arbeiten im Umkreis von etwa 40 km.");
  });

  it("links to the about page and puts the photo after the text", () => {
    expect(html).toMatch(/<a href="\/ueber-uns"[^>]*>.*?Mehr über uns/);
    expect(html.indexOf("data-photo")).toBeGreaterThan(html.indexOf("<h2"));
  });

  it("shows photo 2 with its alt text in the language of the page", () => {
    const english = render(
      <AboutTeaser title="About us" paragraphs={[]} />,
      "en",
    );

    expect(photos(html)).toEqual([2]);
    expect(altOf(images(html)[0] ?? "")).toBe(de.Photos["02"]);
    expect(altOf(images(english)[0] ?? "")).toBe(en.Photos["02"]);
  });
});

describe("Testimonials", () => {
  const html = render(<Testimonials testimonials={testimonials} />);

  it("names itself by the h2 from messages", () => {
    expect(html).toContain('aria-labelledby="stimmen-titel"');
    expect(tagWithId(html, "stimmen-titel")).toMatch(/^<h2 /);
    expect(textOf(html)).toContain(de.HomePage.testimonialsTitle);
  });

  it("shows the quotes with German quotation marks and an author each", () => {
    expect(count(html, /<figure /g)).toBe(3);
    expect(count(html, /<blockquote>/g)).toBe(3);
    expect(html).toContain("„Die Küche passt auf den Zentimeter.“");
    expect(html).toMatch(/<figcaption [^>]*>.*?Familie K., Einfamilienhaus/);
  });

  it("uses English quotation marks on /en", () => {
    const english = render(<Testimonials testimonials={testimonials} />, "en");

    expect(english).toContain("“Die Küche passt auf den Zentimeter.”");
  });

  it("has columns only from lg, so no quote stands alone in a row below", () => {
    const columns = classesOf(html).filter((name) =>
      name.includes("grid-cols"),
    );

    expect(columns).toContain("lg:grid-cols-3");
    expect(columns.filter((name) => /^(sm|md):/.test(name))).toEqual([]);
  });

  it("is left out without testimonials", () => {
    expect(render(<Testimonials testimonials={[]} />)).toBe("");
  });
});

describe("Contact", () => {
  const html = render(
    <Contact
      company={company}
      openingHours={openingHours}
      serviceArea={serviceArea}
    />,
  );

  it("is a band with a line on top, named by the h2, with the intro from messages", () => {
    const section = html.match(/^<section [^>]*>/)?.[0] ?? "";

    expect(section).toContain('aria-labelledby="kontakt-titel"');
    expect(section).toContain("border-t");
    expect(section).toContain("border-linie");
    expect(tagWithId(html, "kontakt-titel")).toMatch(/^<h2 /);
    expect(textOf(html)).toContain(de.HomePage.contactTitle);
    expect(html).toContain(de.HomePage.contactIntro);
  });

  it("shows the phone as a tel: link at the top of the scale", () => {
    const phone = html.match(/<a href="tel:\+498999998412"[^>]*>/)?.[0] ?? "";

    expect(phone).toContain("text-tel-lg");
    expect(html).toContain(">089 99998 412</a>");
  });

  it("shows the e-mail on the .example domain and the address", () => {
    expect(html).toContain('href="mailto:info@tannrieder.example"');
    expect(html).toContain("Werkstattweg 4");
    expect(html).toContain("85999 Wendelfing");
  });

  it("lists the opening hours from SiteSettings", () => {
    expect(textOf(html)).toContain(de.HomePage.contactHours);
    expect(count(html, /<dt /g)).toBe(2);
    expect(html).toContain("7:00–16:30 Uhr");
  });

  it("ends with the area of work and the request button", () => {
    expect(html).toContain("im Umkreis von etwa 40 km um Wendelfing");
    expect(html).toMatch(/<a href="\/anfrage"[^>]*>.*?Projekt anfragen/);
  });
});

describe("the photographs of the home page", () => {
  const html = [
    render(<Hero {...hero} />),
    render(<Services services={services} />),
    render(<Projects projects={featuredProjects} />),
    render(<Process steps={processSteps} />),
    render(<Jobs title="Wir suchen Verstärkung" paragraphs={[]} jobs={jobs} />),
    render(<AboutTeaser title="Familienbetrieb" paragraphs={[]} />),
  ].join("");

  it("shows no photo twice", () => {
    const shown = photos(html);

    expect(shown).toHaveLength(11);
    expect(new Set(shown).size).toBe(shown.length);
  });

  it("gives every photo an alt text and a list of widths, from our own domain", () => {
    expect(images(html)).toHaveLength(11);
    for (const image of images(html)) {
      expect(altOf(image)).not.toBe("");
      expect(image).toContain("sizes=");
      expect(image).toMatch(/srcSet="\/_next\/image\?url=/);
      expect(image).not.toMatch(/https?:/);
    }
  });

  it("draws no picture in code any more", () => {
    for (const name of [
      "AboutTeaser",
      "Hero",
      "Jobs",
      "Process",
      "Projects",
      "Services",
    ]) {
      const source = readFileSync(`src/components/home/${name}.tsx`, "utf8");

      expect(source, name).not.toContain("CodeVisual");
      expect(source, name).not.toContain("TiltVisual");
    }
  });
});

describe("sceneStep", () => {
  it("splits a caption at the first colon or full stop", () => {
    expect(sceneStep(CAPTIONS[0] ?? "")).toEqual({
      title: "Zuschnitt",
      text: "Jedes Teil wird in unserer Werkstatt millimetergenau zugeschnitten.",
    });
    expect(sceneStep(CAPTIONS[5] ?? "")).toEqual({
      title: "Fertig",
      text: "Vom Aufmaß bis zur Montage in 8–10 Wochen.",
    });
  });

  it("starts the English text with a capital letter", () => {
    expect(
      sceneStep(
        "Cutting: every part is cut to the millimetre in our workshop.",
      ),
    ).toEqual({
      title: "Cutting",
      text: "Every part is cut to the millimetre in our workshop.",
    });
  });

  it("keeps a caption without a short name in front as text", () => {
    expect(sceneStep("  Ohne Namen davor  ")).toEqual({
      title: null,
      text: "Ohne Namen davor",
    });
    expect(sceneStep("Zuschnitt:")).toEqual({
      title: null,
      text: "Zuschnitt:",
    });
    const long = `${"Sehr langer Satz ohne Pause ".repeat(2)}: Text.`;
    expect(sceneStep(long).title).toBeNull();
  });
});

describe("texts and files of the home sections", () => {
  it("has the section texts in both languages", () => {
    for (const messages of [de, en]) {
      expect(messages.HomePage.skipAnimation).toBeTruthy();
      expect(messages.HomePage.servicesTitle).toBeTruthy();
      expect(messages.HomePage.statement).toContain("<em>");
      expect(messages.HomePage.statementLabel).toBeTruthy();
      expect(messages.HomePage.sceneTitle).toBeTruthy();
      expect(messages.HomePage.sceneIntro).toBeTruthy();
      expect(messages.HomePage.sceneStep).toContain("{current}");
      expect(messages.HomePage.sceneImageAlt).toBeTruthy();
      expect(messages.HomePage.projectsTitle).toBeTruthy();
      expect(messages.HomePage.projectMeta).toContain("{duration}");
      expect(messages.HomePage.processNote).toBeTruthy();
      expect(messages.Process.title).toBeTruthy();
      expect(messages.HomePage.trialDayCta).toBeTruthy();
      expect(messages.HomePage.testimonialsTitle).toBeTruthy();
      expect(messages.HomePage.quote).toContain("{text}");
      expect(messages.HomePage.contactTitle).toBeTruthy();
      expect(messages.HomePage.contactIntro).toBeTruthy();
      expect(messages.HomePage.contactHours).toBeTruthy();
      expect(messages.HomePage.hours).toContain("{hours}");
    }
  });

  it("keeps the frames of the scene with the scene's code, and no image code in the client section", () => {
    expect(existsSync("public/images/3d")).toBe(false);
    for (const file of ["WardrobeSection.tsx", "WardrobeStill.tsx"]) {
      const source = readFileSync(`src/components/wardrobe/${file}`, "utf8");
      expect(source, file).not.toContain("next/image");
    }
  });

  it("has no photo stand-ins or demo data left", () => {
    expect(existsSync("src/components/ui/PhotoPlaceholder.tsx")).toBe(false);
    expect(existsSync("src/content/demo-home.ts")).toBe(false);
    expect(existsSync("src/content/demo-site.ts")).toBe(false);
    expect(
      readFileSync("src/app/(frontend)/globals.css", "utf8"),
    ).not.toContain("photo-placeholder");
  });
});

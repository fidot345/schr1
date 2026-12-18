import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DevStilPage, {
  generateMetadata,
} from "@/app/(frontend)/[locale]/dev/stil/page";
import {
  CONTRAST_PAIRS,
  colorVariables,
  contrast,
  FONT_PAIRS,
  pairOf,
  STIL_COLORS,
  TYPE_SCALE,
} from "@/components/stil/tokens";
import de from "../../messages/de.json";
import en from "../../messages/en.json";
import { render } from "./support/render";

const moduleCss = readFileSync("src/components/stil/stil.module.css", "utf8");
const siteCss = readFileSync("src/app/(frontend)/globals.css", "utf8");

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  },
}));

type LinkProps = {
  href: string | { pathname: string; params?: { slug: string } };
  children?: ReactNode;
  className?: string;
  "data-pin"?: string;
};

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, className, ...rest }: LinkProps) => (
    <a
      className={className}
      data-pin={rest["data-pin"]}
      href={
        typeof href === "string"
          ? href
          : href.pathname.replace("[slug]", href.params?.slug ?? "")
      }
    >
      {children}
    </a>
  ),
}));

vi.mock("next-intl/server", () => import("./support/translations"));

/* next/font needs the Next.js compiler; the class names are enough here. */
vi.mock("@/components/stil/fonts", () => ({ fontVariables: "stil-fonts" }));

/* The masters are imported as files, which only the Next.js build reads. */
vi.mock("@/lib/photo-files", () => ({
  photoFile: (photo: { file: string; width: number; height: number }) => ({
    src: `/_next/static/media/${photo.file}`,
    width: photo.width,
    height: photo.height,
    blurDataURL: "data:image/jpeg;base64,AAAA",
  }),
}));

/* What the admin panel holds after the seed, in German. */
vi.mock("@/lib/content", () => ({
  getSiteSettings: async () => ({
    company: {
      name: "Schreinerei Tannrieder",
      logoWord: "Tannrieder",
      phone: "089 99998 412",
    },
  }),
  getServices: async () => [
    { id: 1, title: "Küchen", slug: "kuechen", summary: "A", visual: "kueche" },
    {
      id: 2,
      title: "Schränke & Möbel",
      slug: "schraenke-moebel",
      summary: "B",
      visual: "schrank",
    },
    { id: 3, title: "Türen", slug: "tueren", summary: "C", visual: "tuer" },
    {
      id: 4,
      title: "Innenausbau",
      slug: "innenausbau",
      summary: "D",
      visual: "ausbau",
    },
  ],
  getHomePage: async () => ({
    hero: {
      title: "Möbel nach Maß aus unserer Werkstatt in Wendelfing",
      text: "Küchen, Einbauschränke, Türen und Innenausbau.",
      visual: "werkbank",
      facts: [
        { id: "a", highlight: "Meisterbetrieb", text: "seit 1989" },
        { id: "b", highlight: "Neun Leute", text: "in der eigenen Werkstatt" },
        { id: "c", highlight: "Montage", text: "im Umkreis von 40 km" },
      ],
    },
    featuredProjects: [
      {
        id: 1,
        title: "Wohnküche in Eiche",
        slug: "wohnkueche-in-eiche",
        objectType: "Einfamilienhaus",
        year: 2025,
        duration: "9 Wochen",
        visual: "kueche",
      },
      {
        id: 2,
        title: "Einbauschrank unter der Dachschräge",
        slug: "einbauschrank-unter-der-dachschraege",
        objectType: "Dachgeschosswohnung",
        year: 2025,
        duration: "6 Wochen",
        visual: "dachschraege",
      },
      {
        id: 3,
        title: "Innentüren für einen Altbau",
        slug: "innentueren-fuer-einen-altbau",
        objectType: "Altbau",
        year: 2024,
        duration: "8 Wochen",
        visual: "tuer",
      },
    ],
    processSteps: [
      { id: "1", title: "Aufmaß vor Ort", text: "Wir kommen zu Ihnen." },
      { id: "2", title: "Entwurf und Angebot", text: "Sie bekommen Entwurf." },
      { id: "3", title: "Fertigung in der Werkstatt", text: "Alle Teile." },
      { id: "4", title: "Montage", text: "Unser Team baut bei Ihnen ein." },
    ],
    sceneSteps: [
      { id: "1", title: "Zuschnitt", text: "Jedes Teil wird zugeschnitten." },
      { id: "2", title: "Korpus", text: "Seiten, Boden und Deckel." },
      { id: "3", title: "Innenleben", text: "Rückwand und Fachböden." },
      { id: "4", title: "Fronten", text: "Die Türen werden eingepasst." },
      { id: "5", title: "Montage", text: "Wir bauen bei Ihnen ein." },
      { id: "6", title: "Fertig", text: "In 8–10 Wochen." },
    ],
    sceneButton: "Projekt anfragen",
    about: {
      title: "Familienbetrieb seit 1989",
      paragraphs: ["Georg Tannrieder hat die Werkstatt 1989 gegründet."],
      visual: "werkbank",
      principles: [],
    },
  }),
}));

const props = (locale: "de" | "en", pair?: string) => ({
  params: Promise.resolve({ locale }),
  searchParams: Promise.resolve(pair === undefined ? {} : { pair }),
});

const page = async (locale: "de" | "en", pair?: string) =>
  render(await DevStilPage(props(locale, pair)), locale);

/** The declarations of the first rule with exactly this selector. */
const rule = (selector: string): string => {
  const at = moduleCss.indexOf(`\n${selector} {\n`);
  expect(at, selector).toBeGreaterThanOrEqual(0);
  return moduleCss.slice(at, moduleCss.indexOf("\n}", at));
};

/** Every file under a folder. */
const filesIn = (folder: string): string[] =>
  readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? filesIn(path) : [path];
  });

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("/dev/stil", () => {
  it("is a 404 in production", async () => {
    vi.stubEnv("NODE_ENV", "production");

    await expect(DevStilPage(props("de"))).rejects.toThrow("404");
    await expect(DevStilPage(props("en"))).rejects.toThrow("404");
    await expect(DevStilPage(props("de", "2"))).rejects.toThrow("404");
    expect(await generateMetadata(props("de"))).toEqual({});
    expect(await generateMetadata(props("en"))).toEqual({});
  });

  it("is a 404 in production whatever else STIL_PAGE says", async () => {
    vi.stubEnv("NODE_ENV", "production");

    for (const value of ["", "false", "1", "TRUE", " true"]) {
      vi.stubEnv("STIL_PAGE", value);
      await expect(DevStilPage(props("de")), value).rejects.toThrow("404");
      expect(await generateMetadata(props("de")), value).toEqual({});
    }
  });

  it("is there in a production build made with STIL_PAGE=true", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("STIL_PAGE", "true");

    expect(await page("de")).toContain('id="stil" data-pair="1"');
    expect(await generateMetadata(props("de"))).toMatchObject({
      robots: { index: false, follow: false },
    });
  });

  it("is built in by the owner's own build only, never on Vercel", () => {
    const config = readFileSync("next.config.ts", "utf8");

    // The value the page reads is decided at build time, in one place.
    expect(config).toContain(
      'process.env.STIL_PAGE?.trim() === "true" && !process.env.VERCEL ? "true" : "";',
    );
    expect(config).toContain("env: { STIL_PAGE: stilPage },");
  });

  it("is a 404 in a test run too: only `next dev` shows it", async () => {
    vi.stubEnv("NODE_ENV", "test");

    await expect(DevStilPage(props("de"))).rejects.toThrow("404");
  });

  it("is noindex in development", async () => {
    vi.stubEnv("NODE_ENV", "development");

    expect(await generateMetadata(props("de"))).toMatchObject({
      title: de.DevStil.metaTitle,
      robots: { index: false, follow: false },
    });
  });

  it.each([
    ["de", de],
    ["en", en],
  ] as const)(
    "shows the blocks of the home page with the photographs, in %s",
    async (locale, messages) => {
      vi.stubEnv("NODE_ENV", "development");
      const html = await page(locale);

      // One h1, the title of the home page, word by word.
      expect(html.split("<h1").length - 1).toBe(1);
      const h1 = html.match(/<h1[^>]*>(.*?)<\/h1>/s)?.[1] ?? "";
      expect(h1.replace(/<[^>]+>/g, "").replace(/\s+/g, " ")).toContain(
        "Möbel nach Maß aus unserer Werkstatt in Wendelfing",
      );

      // The hero photograph loads first, with its alt.
      expect(html).toContain(`alt="${messages.Photos["01"]}"`);
      expect(html).toContain("01-hero-hobel.jpg");

      // The four services and the three projects, each with its own photo.
      for (const file of [
        "04-",
        "05-",
        "06-",
        "07-",
        "08-",
        "09-",
        "11-",
        "18-",
        "02-",
      ]) {
        expect(html, file).toMatch(
          new RegExp(`%2F_next%2Fstatic%2Fmedia%2F${file}[a-z0-9-]+\\.jpg`),
        );
      }
      expect(html).toContain('href="/leistungen/kuechen"');
      expect(html).toContain('href="/referenzen/wohnkueche-in-eiche"');

      // The intro statement keeps its few words in italic.
      expect(html).toMatch(/<em>[^<]+<\/em>/);
      expect(html).toContain(`>${messages.Process.title}</h2>`);

      // The frame of the 3D section: six steps, the last one current.
      expect(html.split('aria-current="step"').length - 1).toBe(1);
      expect(html).toContain(">Zuschnitt</span>");

      // The demo note of the site.
      expect(html).toContain(messages.Demo.notice);
    },
  );

  it.each([
    ["de", de],
    ["en", en],
  ] as const)(
    "shows type, palette, contrast, buttons and the reveal, in %s",
    async (locale, messages) => {
      vi.stubEnv("NODE_ENV", "development");
      const html = await page(locale);
      const groups = messages.DevStil.groups;

      for (const group of Object.values(groups)) {
        expect(html).toContain(`>${group}</h3>`);
      }
      for (const hex of Object.values(STIL_COLORS)) {
        expect(html).toContain(hex.toUpperCase());
      }
      for (const step of TYPE_SCALE) {
        expect(html).toContain(`>${messages.DevStil.type[step.name]}</strong>`);
      }
      for (const { sans, serif } of FONT_PAIRS) {
        expect(html).toContain(sans);
        expect(html).toContain(serif);
      }
      // One row of the contrast table for each pair of colours.
      expect(html.match(/<tbody>.*<\/tbody>/s)?.[0].split("<tr").length).toBe(
        CONTRAST_PAIRS.length + 1,
      );
      expect(html).toContain(locale === "de" ? "15,80:1" : "15.80:1");

      expect(html.split('data-pin="hover"').length - 1).toBeGreaterThanOrEqual(
        4,
      );
      expect(html.split('data-pin="focus"').length - 1).toBe(2);
      expect(html).toContain(`>${messages.DevStil.reveal.replay}</button>`);
    },
  );

  it("opens with pair 1, and with pair 2 by the address", async () => {
    vi.stubEnv("NODE_ENV", "development");

    expect(await page("de")).toContain('id="stil" data-pair="1"');
    expect(await page("de", "2")).toContain('id="stil" data-pair="2"');
    expect(await page("de", "9")).toContain('id="stil" data-pair="1"');

    const html = await page("en", "2");
    expect(html.split('aria-pressed="true"').length - 1).toBe(1);
    expect(html).toMatch(/aria-pressed="true"[^>]*aria-label="[^"]*Hanken/);
  });
});

describe("the tokens of the look «Werkstatt im Licht»", () => {
  it("measures contrast as WCAG does", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#ffffff", "#ffffff")).toBe(1);
    expect(contrast("#1c1a17", "#f6f4ef")).toBeCloseTo(
      contrast("#f6f4ef", "#1c1a17"),
      10,
    );
  });

  it("has every pair of text and background at its contrast", () => {
    expect(CONTRAST_PAIRS.length).toBeGreaterThanOrEqual(10);
    for (const { front, back, needs } of CONTRAST_PAIRS) {
      expect(
        contrast(STIL_COLORS[front], STIL_COLORS[back]),
        `${front} on ${back}`,
      ).toBeGreaterThanOrEqual(needs);
    }
  });

  it("gives the page one variable for each colour", () => {
    const variables = colorVariables();

    expect(Object.keys(variables)).toHaveLength(
      Object.keys(STIL_COLORS).length,
    );
    // Whatever the styles read and do not set themselves is a colour of
    // the palette, a font of next/font or the place of a word in its line.
    const read = new Set(
      [...moduleCss.matchAll(/var\((--[a-z0-9-]+)/g)].map((match) => match[1]),
    );
    const set = new Set(
      [...moduleCss.matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((match) => match[1]),
    );
    const given = [...read].filter((name) => !set.has(name));
    expect(given.length).toBeGreaterThan(8);
    for (const name of given) {
      expect(
        name in variables ||
          name.startsWith("--stil-") ||
          ["--i", "--row"].includes(name),
        name,
      ).toBe(true);
    }
  });

  it("has no colour of its own in the styles", () => {
    // No hex at all; the only rgb() is the dark of the band, for gradients.
    expect(moduleCss.match(/#[0-9a-fA-F]{3,8}\b/g)).toBeNull();
    const dark = STIL_COLORS.dark
      .slice(1)
      .match(/../g)
      ?.map((part) => Number.parseInt(part, 16))
      .join(" ");
    const rgbs = moduleCss.match(/rgb\(\d+ \d+ \d+/g) ?? [];
    expect(rgbs.length).toBeGreaterThan(0);
    for (const rgb of rgbs) {
      expect(rgb).toBe(`rgb(${dark}`);
    }
  });

  it("writes the type scale of the page as the styles set it", () => {
    for (const step of TYPE_SCALE) {
      const css = rule(`.${step.name}`);
      const [min, max] = step.size;
      const size = css.match(/font-size: ([^;]+);/)?.[1] ?? "";

      if (min === max) {
        expect(size, step.name).toBe(`${min / 16}rem`);
      } else {
        expect(size, step.name).toMatch(
          new RegExp(`^clamp\\(${min / 16}rem, .+, ${max / 16}rem\\)$`),
        );
      }
      expect(css, step.name).toContain(`font-weight: ${step.weight};`);
      expect(css, step.name).toContain(`line-height: ${step.lineHeight};`);
      expect(css, step.name).toContain(
        `letter-spacing: ${step.tracking === 0 ? "0" : `${step.tracking}em`};`,
      );
    }
  });

  it("measures the shade of the first screen with the size of the title", () => {
    const display = rule(".display").match(/font-size: ([^;]+);/)?.[1];

    expect(display).toMatch(/^clamp\(/);
    expect(moduleCss).toContain(`--title-size: ${display};`);
    // The title is as wide as the shade takes it to be.
    const end = moduleCss.match(/--title-end: calc\(([^;]+)\);/)?.[1] ?? "";
    expect(end.replace(/\s+/g, " ").trim()).toBe(
      "max(0px, (100% - var(--max)) / 2) + var(--gutter) + 7.5 * var(--title-size)",
    );
    expect(moduleCss).toMatch(/\.heroTitle \{\s+max-width: 7\.5em;/);
  });

  it("knows two pairs and falls back to the first", () => {
    expect(FONT_PAIRS.map(({ id }) => id)).toEqual(["1", "2"]);
    expect(pairOf("2")).toBe("2");
    expect(pairOf(undefined)).toBe("1");
    expect(pairOf(["2", "1"])).toBe("1");
    expect(pairOf("3")).toBe("1");
  });

  it("moves only opacity and transform", () => {
    const frames = moduleCss.match(/@keyframes [a-z]+ \{.*?\n\}/gs) ?? [];

    expect(frames.length).toBeGreaterThan(0);
    for (const frame of frames) {
      const properties = [...frame.matchAll(/^\s+([a-z-]+):/gm)].map(
        (match) => match[1],
      );
      for (const property of properties) {
        expect(["opacity", "transform", "translate"]).toContain(property);
      }
    }
    // Nothing the browser paints anew in every frame: no clip, no filter,
    // no size, also not in a transition.
    const transitions = [...moduleCss.matchAll(/transition:\s*([^;]+);/g)]
      .flatMap((match) => match[1].split(","))
      .map((part) => part.trim().split(/\s+/)[0]);
    for (const property of transitions) {
      expect([
        "clip-path",
        "filter",
        "width",
        "height",
        "top",
        "left",
      ]).not.toContain(property);
    }
    expect(moduleCss).not.toMatch(/clip-path:\s*inset\(100%/);
    expect(moduleCss).toContain("@media (prefers-reduced-motion: reduce)");
  });

  it("shows the title of the first screen from its first frame", () => {
    // AGENTS.md, rule 13: from an opacity of 0.2, never from nothing and
    // never from behind the mask the headings below rise out of.
    const arrive = moduleCss.match(/@keyframes arrive \{.*?\n\}/s)?.[0] ?? "";

    expect(arrive).toMatch(/from \{\s+opacity: 0\.2;/);
    expect(arrive).not.toMatch(/translateY\(1\d\d%\)/);
    expect(rule(".wordsAtLoad .wordInner")).toContain(
      "animation: arrive 600ms var(--ease) both;",
    );
    expect(rule(".wordsAtLoad .word")).toContain("overflow: visible;");
  });
});

describe("the site next to the style page", () => {
  it("keeps the classes of the style page out of the site's CSS", () => {
    expect(siteCss).toContain('@source not "../../components/stil";');
  });

  it("uses the style page, its fonts and the photographs nowhere else", () => {
    const own = [
      join("src", "components", "stil"),
      join("src", "app", "(frontend)", "[locale]", "dev", "stil"),
    ];
    const others = filesIn("src").filter(
      (path) =>
        /\.(ts|tsx|css)$/.test(path) &&
        !own.some((folder) => path.startsWith(folder)),
    );

    expect(others.length).toBeGreaterThan(100);
    for (const path of others) {
      const source = readFileSync(path, "utf8");
      // The site's CSS names the folder once, to keep its classes out.
      if (!path.endsWith("globals.css")) {
        expect(source, path).not.toMatch(/components\/stil/);
      }
      if (!path.endsWith(join("lib", "photo-files.ts"))) {
        // An import, not a word in a comment.
        expect(source, path).not.toMatch(
          /from "[^"]*(photo-files|assets\/photos)/,
        );
      }
      expect(source, path).not.toMatch(/stil\.module|stil\/fonts/);
    }
  });
});

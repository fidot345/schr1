import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  displayEm,
  hasLateUmlaut,
  measureTitle,
  titleWords,
  WORD_SPACE,
  wordParts,
} from "@/lib/display-type";
import { ADVANCES, KERNING } from "@/lib/display-widths";
import de from "../../messages/de.json";
import en from "../../messages/en.json";
import { homePage, jobs, projects, services } from "../../seed/data";

/*
 * The width of a title in the display font, known on the server (decision
 * 16, session 80): the table of letters scripts/display-widths.mjs writes
 * and what src/lib/display-type.ts makes of it — the size of an inner
 * page's title (title-fit) and the widths of a first screen's words
 * (SizedWords).
 */

const CSS = readFileSync("src/app/(frontend)/globals.css", "utf8");

describe("the letters of the display font", () => {
  it("has every capital, the umlauts, the figures and the signs of a title", () => {
    for (const letter of "ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ0123456789 -–.,:&/()") {
      expect(ADVANCES[letter], letter).toBeGreaterThan(100);
    }
    // Capitals only: the headings are set in capitals.
    expect(ADVANCES.a).toBeUndefined();
    expect(ADVANCES.ß).toBeUndefined();
  });

  it("is narrow: a capital is less than half an em wide on average", () => {
    const capitals = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map(
      (letter) => ADVANCES[letter] ?? 0,
    );
    const mean = capitals.reduce((sum, width) => sum + width, 0) / 26;
    expect(mean).toBeGreaterThan(400);
    expect(mean).toBeLessThan(500);
  });

  it("keeps only kerning worth keeping, between letters it knows", () => {
    for (const [pair, value] of Object.entries(KERNING)) {
      const letters = [...pair];
      expect(letters).toHaveLength(2);
      for (const letter of letters) {
        expect(ADVANCES[letter], pair).toBeDefined();
      }
      expect(Math.abs(value), pair).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("the width of a text", () => {
  it("is the sum of its letters in capitals, with their kerning", () => {
    expect(displayEm("I")).toBe((ADVANCES.I ?? 0) / 1000);
    expect(displayEm("eiche")).toBe(displayEm("EICHE"));
    expect(displayEm("AV")).toBeCloseTo(
      ((ADVANCES.A ?? 0) + (ADVANCES.V ?? 0) + (KERNING.AV ?? 0)) / 1000,
      6,
    );
    expect(displayEm("")).toBe(0);
  });

  it("sets ß as SS, as the capitals of the page do", () => {
    expect(displayEm("Maß")).toBe(displayEm("MASS"));
  });

  it("gives a soft hyphen no width", () => {
    expect(displayEm("Datenschutz\u00ADerklärung")).toBe(
      displayEm("Datenschutzerklärung"),
    );
  });

  it("does not guess a letter it has not measured", () => {
    expect(displayEm("Café")).toBeNull();
    expect(displayEm("Алан")).toBeNull();
  });

  it("matches Fedor's sample: the two titles across a column of 1177 px", () => {
    // docs/screenshots/s80-input/README-s80-input.txt: about 122 and 155 px.
    const about = measureTitle("Familienbetrieb seit 1989");
    const kitchen = measureTitle("Wohnküche in Eiche");
    expect(1177 / (about?.line ?? 0)).toBeCloseTo(122, 0);
    expect(1177 / (kitchen?.line ?? 0)).toBeCloseTo(155, 0);
  });
});

describe("the measure of a title", () => {
  it("splits it into the words Words shows", () => {
    expect(titleWords("  Möbel nach\tMaß \n")).toEqual([
      "Möbel",
      "nach",
      "Maß",
    ]);
  });

  it("breaks a word after its hyphens only", () => {
    expect(wordParts("Made-to-measure")).toEqual(["Made-", "to-", "measure"]);
    expect(wordParts("(m/w/d)")).toEqual(["(m/w/d)"]);
    expect(wordParts("-")).toEqual(["-"]);
    expect(wordParts("Küche")).toEqual(["Küche"]);
  });

  it("adds the words and the spaces between them to a line", () => {
    const measure = measureTitle("Wohnküche in Eiche");
    const words = ["Wohnküche", "in", "Eiche"].map(
      (word) => displayEm(word) ?? 0,
    );
    expect(measure?.words.map((parts) => parts[0]?.em)).toEqual(
      words.map((width) => Math.round(width * 1000) / 1000),
    );
    expect(measure?.line).toBeCloseTo(
      words.reduce((sum, width) => sum + width, 0) + 2 * WORD_SPACE,
      3,
    );
    expect(measure?.widest).toBeCloseTo(Math.max(...words), 3);
  });

  it("keeps the parts of a hyphenated word as wide as the word", () => {
    const measure = measureTitle("Made-to-measure furniture");
    const parts = measure?.words[0] ?? [];
    expect(parts.map((part) => part.text)).toEqual(["Made-", "to-", "measure"]);
    expect(parts.reduce((sum, part) => sum + part.em, 0)).toBeCloseTo(
      displayEm("Made-to-measure") ?? 0,
      2,
    );
    // The widest piece that cannot break is a part, not the whole word.
    expect(measure?.widest).toBeLessThan(displayEm("Made-to-measure") ?? 0);
  });

  it("counts a soft hyphen as a break only in a flowing title", () => {
    const title = "Datenschutz\u00ADerklärung";
    const whole = displayEm("Datenschutzerklärung") ?? 0;
    expect(measureTitle(title)?.widest).toBeCloseTo(whole, 3);
    const flowing = measureTitle(title, { flowing: true });
    expect(flowing?.line).toBeCloseTo(whole, 3);
    expect(flowing?.widest).toBeCloseTo(
      (displayEm("Datenschutz") ?? 0) + (ADVANCES["-"] ?? 0) / 1000,
      3,
    );
  });

  it("gives up on an empty title and on a letter it does not know", () => {
    expect(measureTitle("")).toBeNull();
    expect(measureTitle("   ")).toBeNull();
    expect(measureTitle("Café Müller")).toBeNull();
  });

  it("measures every title of the demo content and of the pages", () => {
    const titles = [
      ...[homePage.text.de, homePage.text.en].map((page) => page.hero.title),
      ...[...services, ...projects, ...jobs].flatMap((entry) => [
        entry.text.de.title,
        entry.text.en.title,
      ]),
      ...[de, en].flatMap((messages) => [
        messages.ServicesPage.title,
        messages.ProjectsPage.title,
        messages.CareersPage.title,
        messages.ContactPage.title,
        messages.RequestPage.title,
        messages.ImprintPage.title,
        messages.PrivacyPage.title,
        messages.NotFoundPage.title,
      ]),
    ];
    expect(titles.length).toBeGreaterThan(40);
    for (const title of titles) {
      expect(measureTitle(title, { flowing: true }), title).not.toBeNull();
    }
  });

  it("lets every title of the pages stand on a phone: its widest piece fits at a size one can read", () => {
    // A phone of 360 px has a column of 320 px. title-fit never sets a
    // title larger than its widest piece fits, so nothing overflows; the
    // longest word we have, «Datenschutzerklärung» without a soft hyphen,
    // is still 35 px high there.
    const titles = [
      ...[...services, ...projects, ...jobs].flatMap((entry) => [
        entry.text.de.title,
        entry.text.en.title,
      ]),
      de.PrivacyPage.title,
      en.PrivacyPage.title,
      de.ImprintPage.title,
    ];
    for (const title of titles) {
      const widest = measureTitle(title, { flowing: true })?.widest ?? 99;
      expect(320 / widest, title).toBeGreaterThanOrEqual(34);
    }
  });
});

describe("an umlaut in a second line", () => {
  it("is none when the only umlauts are in the first word", () => {
    expect(
      hasLateUmlaut("Möbel nach Maß aus unserer Werkstatt in Wendelfing"),
    ).toBe(false);
    expect(hasLateUmlaut("Made-to-measure furniture")).toBe(false);
    expect(hasLateUmlaut("Küchen")).toBe(false);
  });

  it("is one when a later word has dots above a capital", () => {
    expect(hasLateUmlaut("Einbauschrank unter der Dachschräge")).toBe(true);
    expect(hasLateUmlaut("Schränke & Möbel")).toBe(true);
    expect(hasLateUmlaut("Wohnküche in Eiche")).toBe(false);
  });

  it("keeps the home page's title on its close lines in both languages", () => {
    expect(hasLateUmlaut(homePage.text.de.hero.title)).toBe(false);
    expect(hasLateUmlaut(homePage.text.en.hero.title)).toBe(false);
  });
});

describe("the rules that use the widths", () => {
  it("sizes a fitted title by the column, the title and its widest piece", () => {
    const rule = CSS.match(/@utility title-fit \{[\s\S]*?\n\}/)?.[0] ?? "";
    expect(rule).toContain("99.8cqi / var(--title-em)");
    expect(rule).toContain("99.8cqi / var(--title-word-em)");
    expect(rule).toContain("var(--text-display)");
    expect(rule).toContain("var(--title-cap)");
    // Lines 1 apart: an umlaut in a second line does not touch the first.
    expect(rule).toContain("line-height: var(--text-h1--line-height)");
  });

  it("gives a sized word its width and the font's space after it", () => {
    expect(CSS).toMatch(
      /\.words-sized \.word \{[^}]*inline-size: calc\(var\(--em\) \* 1em \+ 0\.12em\)/,
    );
    expect(CSS).toMatch(
      /\.words-sized \.word-end \{[^}]*margin-inline-end: calc\(var\(--space\) \* 1em - 0\.06em\)/,
    );
    expect(CSS).toMatch(/\.word-space \{\s*font-size: 0;/);
    expect(WORD_SPACE).toBeCloseTo((ADVANCES[" "] ?? 0) / 1000, 6);
  });

  it("fits the footer's word by its width, TANNRIEDER by default", () => {
    const rule = CSS.match(/@utility footer-word \{[\s\S]*?\n\}/)?.[0] ?? "";
    const width = rule.match(/var\(--title-em, ([\d.]+)\)/)?.[1];
    expect(Number(width)).toBeCloseTo(displayEm("Tannrieder") ?? 0, 2);
  });
});

/*
 * The table of widths is for the server. Words — the heading of every
 * section, and of the 3D scene's panel, which is client code — imported
 * it in session 80, and 1.9 KB of gzip went to the browser with the home
 * page. Since then the sized words are a component of their own, and
 * nothing a "use client" file reaches imports the table.
 */
describe("the table of widths stays on the server", () => {
  const source = (path: string) => readFileSync(path, "utf8");
  const files = readdirSync("src", { recursive: true, encoding: "utf8" })
    .map((path) => join("src", path).replaceAll("\\", "/"))
    .filter((path) => /\.tsx?$/.test(path) && !path.includes("(payload)"));

  /** The file an import of the project leads to; undefined for a package. */
  const resolve = (from: string, name: string) => {
    const base = name.startsWith("@/")
      ? join("src", name.slice(2))
      : name.startsWith(".")
        ? join(dirname(from), name)
        : null;
    if (!base) return undefined;
    return [".ts", ".tsx", "/index.ts", "/index.tsx"]
      .map((end) => `${base}${end}`.replaceAll("\\", "/"))
      .find((path) => existsSync(path));
  };

  /** Every file of the project a file imports, itself included. */
  const reached = (start: string) => {
    const seen = new Set<string>();
    const queue = [start];
    while (queue.length > 0) {
      const path = queue.pop() as string;
      if (seen.has(path)) continue;
      seen.add(path);
      const imports = source(path).matchAll(
        /(?:import|export)\s+(?!type\s)[^;]*?from\s+"([^"]+)"|import\("([^"]+)"\)/g,
      );
      for (const match of imports) {
        const next = resolve(path, match[1] ?? match[2] ?? "");
        if (next) queue.push(next);
      }
    }
    return seen;
  };

  it("no client code reaches the table", () => {
    const clients = files.filter((path) =>
      /^\s*(?:\/\*[\s\S]*?\*\/\s*)?"use client";/.test(source(path)),
    );
    expect(clients.length).toBeGreaterThan(10);
    for (const client of clients) {
      const all = reached(client);
      expect(all.has("src/lib/display-widths.ts"), client).toBe(false);
      expect(all.has("src/lib/display-type.ts"), client).toBe(false);
    }
    // The scene's panel sets its heading with Words: the check has teeth.
    expect(
      reached("src/components/wardrobe/WardrobeSection.tsx").has(
        "src/components/ui/Words.tsx",
      ),
    ).toBe(true);
  });

  it("Words parts a title without the table; SizedWords brings it", () => {
    expect(reached("src/components/ui/Words.tsx")).toEqual(
      new Set(["src/components/ui/Words.tsx", "src/lib/title-words.ts"]),
    );
    expect(
      reached("src/components/ui/SizedWords.tsx").has(
        "src/lib/display-widths.ts",
      ),
    ).toBe(true);
    for (const user of [
      "src/components/home/Hero.tsx",
      "src/components/ui/PageIntro.tsx",
    ]) {
      expect(source(user), user).toContain("<SizedWords text={title} />");
      expect(source(user), user).not.toContain(`"use client"`);
    }
  });
});

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { THEME_COLORS } from "@/lib/theme-colors";

const css = readFileSync("src/app/(frontend)/globals.css", "utf8");

const declaration = (property: string): string | undefined =>
  css.match(new RegExp(`^\\s*${property}:\\s*([^;]+);`, "m"))?.[1].trim();

/**
 * The look «Werkstatt im Licht»: docs/upgrade-brief.md, `<concept>`, as
 * Fedor chose it after B1 (decision 11). Biome writes hex in lower case.
 */
const COLORS = {
  papier: "#F6F4EF",
  weiss: "#FFFFFF",
  graphit: "#1C1A17",
  schiefer: "#5E574F",
  linie: "#E2DDD4",
  feldrand: "#8F877C",
  // The dark bands: the first screen, the way of working, the footer.
  nacht: "#171411",
  stein: "#A89F94",
  "linie-nacht": "#3A342E",
  "feldrand-nacht": "#6E655B",
  tannengruen: "#1F4537",
  "tannengruen-dunkel": "#15332A",
  salbei: "#B9C4BC",
  "linie-gruen": "#3D6052",
  moos: "#ECE8DF",
  fehler: "#B42318",
} as const;

/**
 * The scale of text of the look: size, line height, weight. Display and
 * headings are large and grow with the window without a step; display, h1
 * and h2 are 400 since decision 15 (session 79; 300 before), h2 larger;
 * the statement and the phone stay light (300); text is 400, buttons and
 * labels 500.
 */
const TEXT_SCALE = {
  display: ["clamp(2.875rem, 1.696rem + 4.837vw, 7.5rem)", "1", "400"],
  h1: ["clamp(2.5rem, 1.863rem + 2.614vw, 5rem)", "1.05", "400"],
  h2: ["clamp(2.25rem, 1.676rem + 2.353vw, 4.5rem)", "1.05", "400"],
  h3: ["clamp(1.375rem, 1.279rem + 0.392vw, 1.75rem)", "1.25", "400"],
  h4: ["1.25rem", "1.3", "400"],
  statement: ["clamp(1.75rem, 1.24rem + 2.092vw, 3.75rem)", "1.2", "300"],
  "tel-lg": ["clamp(2.125rem, 3.4vw, 3rem)", "1.1", "300"],
  tel: ["2rem", "1.15", "300"],
  lead: ["clamp(1.1875rem, 1.14rem + 0.196vw, 1.375rem)", "1.5", "400"],
  body: ["clamp(1.0625rem, 1.047rem + 0.065vw, 1.125rem)", "1.6", "400"],
  ui: ["1rem", "1.5", "400"],
  small: ["0.9375rem", "1.5", "400"],
  xs: ["0.875rem", "1.5", "400"],
  label: ["0.9375rem", "1.3", "500"],
} as const;

describe("design tokens (docs/upgrade-brief.md, the look)", () => {
  it("resets the default Tailwind palette and has exactly the 16 colors", () => {
    expect(declaration("--color-\\*")).toBe("initial");
    const names = [...css.matchAll(/^\s*--color-([a-z-]+):/gm)].map(
      (match) => match[1],
    );
    expect(names.sort()).toEqual(Object.keys(COLORS).sort());
  });

  it.each(Object.entries(COLORS))("color %s is %s", (name, hex) => {
    expect(declaration(`--color-${name}`)?.toUpperCase()).toBe(hex);
  });

  it("has the same values in code as in @theme, for what is drawn outside the page", () => {
    const theme = Object.fromEntries(
      [...css.matchAll(/^\s*--color-([a-z-]+):\s*([^;]+);/gm)].map((match) => [
        match[1],
        match[2].trim(),
      ]),
    );

    expect(THEME_COLORS).toEqual(theme);
  });

  it("has no wood colors left: they were the drawings' in code, gone in session 78", () => {
    const sources = readdirSync("src", { recursive: true, encoding: "utf8" })
      .filter((path) => /\.(tsx?|css)$/.test(path))
      .map((path) => readFileSync(join("src", path), "utf8"));

    for (const source of sources) {
      expect(source).not.toMatch(
        /\b(color|bg|text|fill|stroke|from|via|to|border|decoration)-(holz-hell|holz|holz-dunkel|werkstatt)\b/,
      );
    }
  });

  it("names sRGB in every repeating gradient, for Firefox", () => {
    // Firefox 162 draws a repeating gradient the wrong way round when its
    // stops are blended in Oklab, the default for colors from color-mix:
    // the floors of the drawings came out in the color of their joints
    // (session 72). The drawings are gone; the marks of the scene's scale
    // keep the rule.
    const repeating = [
      ...css.matchAll(/repeating-[a-z]+-gradient\(\s*([^,]*),/g),
    ];

    expect(repeating.length).toBeGreaterThan(0);
    for (const [, first] of repeating) {
      expect(first.trim()).toMatch(/ in srgb$/);
    }
  });

  it("resets the default text sizes and has exactly the 14 steps", () => {
    expect(declaration("--text-\\*")).toBe("initial");
    const steps = new Set(
      [...css.matchAll(/^\s*--text-([a-z][a-z0-9]*(?:-[a-z0-9]+)*):/gm)].map(
        (match) => match[1],
      ),
    );
    expect([...steps].sort()).toEqual(Object.keys(TEXT_SCALE).sort());
  });

  it.each(Object.entries(TEXT_SCALE))(
    "text step %s has its size, line height and weight",
    (name, [size, lineHeight, weight]) => {
      expect(declaration(`--text-${name}`)).toBe(size);
      expect(declaration(`--text-${name}--line-height`)).toBe(lineHeight);
      expect(declaration(`--text-${name}--font-weight`)).toBe(weight);
    },
  );

  it("grows the text with the window without a step: no size is set anew at a breakpoint", () => {
    expect(css).not.toMatch(/@variant \w+ \{\s*--text-/);
    // The large steps stand closer, the labels a little wider.
    for (const step of ["display", "h1", "h2", "h3", "statement"]) {
      expect(declaration(`--text-${step}--letter-spacing`)).toMatch(/^-/);
    }
    // Decision 15: the headings of the display, h1 and h2 stand closer
    // than they did at 300 (-0.035, -0.03, -0.025em).
    expect(declaration("--text-display--letter-spacing")).toBe("-0.045em");
    expect(declaration("--text-h1--letter-spacing")).toBe("-0.04em");
    expect(declaration("--text-h2--letter-spacing")).toBe("-0.035em");
    expect(declaration("--text-label--letter-spacing")).toBe("0.01em");
  });

  it("has one family for text and headings and the serif italic for a few words", () => {
    expect(declaration("--font-\\*")).toBe("initial");
    expect(declaration("--font-sans")).toMatch(/^var\(--font-albert\), /);
    expect(declaration("--font-display")).toBe(declaration("--font-sans"));
    expect(declaration("--font-serif")).toMatch(/^var\(--font-instrument\), /);

    // Decision 11: the italic only through its own utility, in two places.
    const sources = readdirSync("src", { recursive: true, encoding: "utf8" })
      .filter((path) => /\.tsx?$/.test(path))
      .map((path) => [path, readFileSync(join("src", path), "utf8")] as const);
    const italic = sources
      .filter(([, source]) =>
        /(?<![\w-])(serif-italic|font-serif|italic)\b/.test(
          source.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""),
        ),
      )
      .map(([path]) => path.replaceAll("\\", "/"))
      .sort();
    expect(italic).toEqual([
      "app/(frontend)/[locale]/layout.tsx",
      "components/home/Hero.tsx",
      "components/home/Statement.tsx",
    ]);
  });

  it("keeps the 4px spacing unit, square corners and no shadows", () => {
    expect(declaration("--spacing")).toBeUndefined();
    expect(declaration("--radius")).toBe("0rem");
    expect(declaration("--radius-\\*")).toBe("initial");
    expect(declaration("--shadow-\\*")).toBe("initial");
  });

  it("sets the container to 1440px with the fluid side margin, the air between sections and the gap of the grid", () => {
    expect(declaration("--container-page")).toBe("90rem");
    expect(declaration("--spacing-gutter")).toBe(
      "clamp(1.25rem, 0.6rem + 2.7vw, 3.5rem)",
    );
    // 96px on a phone, 200px on a large monitor.
    expect(declaration("--spacing-section")).toBe(
      "clamp(6rem, 4.34rem + 6.8vw, 12.5rem)",
    );
    expect(declaration("--spacing-gap")).toBe(
      "clamp(1rem, 0.6rem + 1.6vw, 2rem)",
    );
  });
});

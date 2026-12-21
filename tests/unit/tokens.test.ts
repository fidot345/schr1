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
 * and h2 are Big Shoulders at 800 since decision 16 (session 80; Albert
 * Sans 400 since decision 15, 300 before), larger and with close lines;
 * the statement and the phone stay light (300); text is 400, buttons and
 * labels 500.
 */
const TEXT_SCALE = {
  display: ["clamp(2.5rem, min(12.8vw, 2rem + 5.33vw), 9rem)", "0.88", "800"],
  h1: ["clamp(3rem, 2.1rem + 3.9vw, 7rem)", "1", "800"],
  h2: ["clamp(2.75rem, 1.859rem + 3.657vw, 6.5rem)", "1", "800"],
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
    // The steps of Albert Sans stand closer, the labels a little wider.
    for (const step of ["h3", "statement"]) {
      expect(declaration(`--text-${step}--letter-spacing`)).toMatch(/^-/);
    }
    // Decision 16: Big Shoulders is narrow by itself and is set as it is
    // drawn (Albert Sans stood closer: -0.045, -0.04, -0.035em).
    for (const step of ["display", "h1", "h2"]) {
      expect(declaration(`--text-${step}--letter-spacing`)).toBe("0");
    }
    expect(declaration("--text-label--letter-spacing")).toBe("0.01em");
  });

  it("sizes the large headings as decision 16 asks, by the window's width alone", () => {
    // What a clamp of rem and vw gives in a window, in px (16 px root).
    const px = (value: string, width: number): number => {
      const term = (text: string): number =>
        text
          .split("+")
          .map((part) => part.trim())
          .reduce((sum, part) => {
            const number = Number.parseFloat(part);
            return (
              sum + (part.endsWith("vw") ? (number * width) / 100 : number * 16)
            );
          }, 0);
      const [, least, middle, most] =
        value.match(/^clamp\(([^,]+), (.+), ([^,]+)\)$/) ?? [];
      const inner = middle?.match(/^min\(([^,]+), (.+)\)$/);
      const preferred = inner
        ? Math.min(term(inner[1] ?? ""), term(inner[2] ?? ""))
        : term(middle ?? "");
      return Math.min(Math.max(term(least ?? ""), preferred), term(most ?? ""));
    };
    const at = (step: string, width: number) =>
      px(declaration(`--text-${step}`) ?? "", width);

    // The home page's title: about 100 px in Fedor's window of 1265 px.
    expect(Math.round(at("display", 1265))).toBe(99);
    // h2: larger than the 57 px it had, smaller than h1 and the display.
    expect(at("h2", 1265)).toBeGreaterThan(57);
    expect(at("h2", 1265)).toBeLessThan(at("h1", 1265));
    expect(at("h1", 1265)).toBeLessThan(at("display", 1265));
    // On a phone «Möbel nach Maß» (6.84 em) stays one line of the column.
    expect(at("display", 390) * 6.84).toBeLessThan(390 - 2 * 20);
    expect(at("display", 360) * 6.84).toBeLessThan(360 - 2 * 20);
    // Each step only grows with the window.
    for (const step of ["display", "h1", "h2"]) {
      const sizes = [320, 390, 768, 1024, 1265, 1440, 1920, 2560].map((width) =>
        at(step, width),
      );
      expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
    }
  });

  it("sizes the heading beside the 3D scene by the window, so the panel of one window keeps its captions on screen", () => {
    const rule = css.match(/@utility scene-title \{([^}]*)\}/)?.[1] ?? "";
    expect(rule).toContain(
      "font-size: min(clamp(2.75rem, 1.76rem + 2.47vw, 6.5rem), 8.1svh);",
    );
    expect(rule).toContain("line-height: var(--text-h2--line-height);");
    expect(rule).toContain("font-weight: var(--text-h2--font-weight);");
    const size = (width: number, height: number) =>
      Math.min(
        Math.min(Math.max(44, 1.76 * 16 + 0.0247 * width), 104),
        0.081 * height,
      );
    // Two lines no higher than the 119 px of the heading until session 80
    // (57 px, lines 1.05 apart) in Fedor's window, and lower where the
    // window is low: there the last caption did not fit before either.
    expect(2 * size(1265, 900)).toBeLessThanOrEqual(119);
    expect(size(1265, 667)).toBeCloseTo(54, 0);
    // «ZUM SCHRANK», the wider of the two lines (5.1 em), in the column
    // of the captions: 366 px at 1265 px, 432 px at 1440 px.
    expect(size(1265, 667) * 5.1).toBeLessThan(366);
    expect(size(1440, 900) * 5.1).toBeLessThan(432);
    // On a phone it is the 44 px of an h2: the heading is not pinned there.
    expect(size(390, 844)).toBe(44);
    expect(size(360, 640)).toBe(44);
  });

  it("has three families: Albert Sans for text, Big Shoulders for the large headings, the serif italic for a few words", () => {
    expect(declaration("--font-\\*")).toBe("initial");
    expect(declaration("--font-sans")).toMatch(/^var\(--font-albert\), /);
    // Decision 16 (session 80): the rule of two families is lifted.
    expect(declaration("--font-display")).toMatch(
      /^var\(--font-shoulders\),\s+"Shoulders Fallback Impact",\s+"Shoulders Fallback",\s+sans-serif$/,
    );
    expect(declaration("--font-serif")).toMatch(/^var\(--font-instrument\), /);

    // Big Shoulders by the size of a heading, in capitals, in its display
    // cut (optical size 72) at every size; nothing else takes the family.
    const large = css.match(
      /:is\(h1, h2\):not\(\[class\]\),\s*\.text-display,\s*\.text-h1,\s*\.text-h2,\s*\.title-fit,\s*\.footer-word,\s*\.footer-ask,\s*\.scene-title \{([^}]*)\}/,
    )?.[1];
    expect(large).toContain("font-family: var(--font-display);");
    expect(large).toContain('font-variation-settings: "opsz" 72;');
    expect(large).toContain("text-transform: uppercase;");
    expect(css.match(/var\(--font-display\)/g)).toHaveLength(1);
    const components = readdirSync("src", { recursive: true, encoding: "utf8" })
      .filter((path) => /\.tsx?$/.test(path) && !path.includes("(payload)"))
      .map((path) => readFileSync(join("src", path), "utf8"));
    for (const source of components) {
      // h3 and smaller stay Albert Sans: no component asks for the family.
      expect(source).not.toMatch(/(?<![\w-])font-display\b/);
    }

    // Until the file is there, a system font cut to its widths and heights.
    const faces = [...css.matchAll(/@font-face \{([^}]*)\}/g)].map(
      (match) => match[1] ?? "",
    );
    expect(faces).toHaveLength(2);
    for (const face of faces) {
      expect(face).toMatch(/font-family: "Shoulders Fallback( Impact)?";/);
      expect(face).toMatch(/src:\s*local\(/);
      expect(face).not.toContain("url(");
      expect(face).toMatch(/size-adjust: \d+%;/);
      expect(face).toMatch(/ascent-override: [\d.]+%;/);
      expect(face).toMatch(/descent-override: [\d.]+%;/);
      // The heights of Big Shoulders (0.986 and 0.215 em) in the face's own
      // size: the line stands where the line of the real font will.
      const size = Number(face.match(/size-adjust: (\d+)%/)?.[1]) / 100;
      const ascent = Number(face.match(/ascent-override: ([\d.]+)%/)?.[1]);
      const descent = Number(face.match(/descent-override: ([\d.]+)%/)?.[1]);
      expect((ascent * size) / 100).toBeCloseTo(0.986, 2);
      expect((descent * size) / 100).toBeCloseTo(0.215, 2);
    }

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

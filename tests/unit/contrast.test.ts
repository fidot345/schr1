import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/app/(frontend)/globals.css", "utf8");

const color = (name: string): string => {
  const match = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6});`));
  if (!match) throw new Error(`No color token --color-${name}`);
  return match[1];
};

// WCAG 2.2 relative luminance and contrast ratio.
const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (foreground: string, background: string): number => {
  const [light, dark] = [
    luminance(color(foreground)),
    luminance(color(background)),
  ].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
};

describe("contrast of token pairs (docs/upgrade-brief.md, the look)", () => {
  it.each([
    ["graphit", "papier"],
    ["graphit", "weiss"],
    ["graphit", "moos"],
    // the filled button
    ["papier", "graphit"],
    // text on the dark bands: the first screen, the way of working
    ["papier", "nacht"],
    ["stein", "nacht"],
    // text on Tannengrün (decision 15): the primary button, the footer, the
    // open menu, and the primary button under the mouse
    ["papier", "tannengruen"],
    ["papier", "tannengruen-dunkel"],
  ])("body text %s on %s passes AAA (7:1)", (text, background) => {
    expect(contrast(text, background)).toBeGreaterThanOrEqual(7);
  });

  it.each([
    // a button under the mouse, and the skip link
    ["papier", "tannengruen"],
    ["weiss", "tannengruen"],
    ["weiss", "tannengruen-dunkel"],
    // secondary button, text button and links
    ["tannengruen", "papier"],
    ["tannengruen", "weiss"],
    ["tannengruen", "moos"],
    ["tannengruen-dunkel", "papier"],
    ["tannengruen-dunkel", "moos"],
    // error text under fields and in the error summary
    ["fehler", "weiss"],
    ["fehler", "papier"],
    ["fehler", "moos"],
    // field hints
    ["schiefer", "weiss"],
    ["schiefer", "papier"],
    // quiet text on a Moos band and beside a line
    ["schiefer", "moos"],
    ["schiefer", "linie"],
    // the light button on the dark bands
    ["graphit", "papier"],
    // the second text and the links of the footer and the open menu on
    // Tannengrün (decision 15), and the request button of the open menu:
    // Tannengrün on paper, the darker green on Moos under the mouse
    ["salbei", "tannengruen"],
    ["tannengruen", "papier"],
    ["tannengruen-dunkel", "moos"],
  ])("text %s on %s passes AA (4.5:1)", (text, background) => {
    expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
  });

  /*
   * A field stands on Weiß (the card of a form) or on Papier. On Moos no
   * field stands, and no framed button: Feldrand on the warm Moos of the
   * look is 2.9:1, so the pair of the old look is not asked for here, and
   * the test below keeps Feldrand off a Moos ground.
   */
  it.each([
    ["feldrand", "weiss"],
    ["feldrand", "papier"],
    ["fehler", "weiss"],
    ["fehler", "papier"],
    ["fehler", "moos"],
    // the frame of a field and of a framed button on the dark bands
    ["feldrand-nacht", "nacht"],
  ])(
    "field border %s (normal, error, checkbox) on %s passes 3:1",
    (line, background) => {
      expect(contrast(line, background)).toBeGreaterThanOrEqual(3);
    },
  );

  it("draws no Feldrand frame on a Moos ground", () => {
    const sources = readdirSync("src/components", {
      recursive: true,
      encoding: "utf8",
    })
      .filter((path) => path.endsWith(".tsx"))
      .map(
        (path) =>
          [path, readFileSync(join("src/components", path), "utf8")] as const,
      );

    for (const [path, source] of sources) {
      for (const [classes] of source.matchAll(
        /"[^"\n]*(?<![\w:-])bg-moos\b[^"\n]*"/g,
      )) {
        expect(classes, path).not.toMatch(/(?<![\w:-])border-feldrand\b/);
      }
    }
  });

  it("light focus ring Papier on the dark bands passes 3:1", () => {
    expect(contrast("papier", "nacht")).toBeGreaterThanOrEqual(3);
    expect(contrast("papier", "graphit")).toBeGreaterThanOrEqual(3);
  });

  it.each([
    ["tannengruen", "papier"],
    ["tannengruen", "weiss"],
    ["tannengruen", "moos"],
  ])(
    "outline %s (focus ring, secondary border) on %s passes 3:1",
    (line, background) => {
      expect(contrast(line, background)).toBeGreaterThanOrEqual(3);
    },
  );
});

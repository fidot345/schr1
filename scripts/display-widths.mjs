/*
 * Measures the letters of the display font, Big Shoulders at weight 800 and
 * optical size 72 (decision 16, session 80), and writes what the server
 * needs to know a title's width before a browser has drawn it:
 * src/lib/display-widths.ts — the advance of each letter and the kerning of
 * each pair, in thousandths of an em (src/lib/display-type.ts reads them).
 *
 * The font is the file next/font fetched for the build, so first build:
 *
 *   npm run build
 *   node scripts/display-widths.mjs
 *
 * Run it again when the font, its weight or its optical size changes
 * (--font-display, .type-display in globals.css). The letters are measured
 * in a browser, as a visitor's browser sets them: no new dependency.
 * `--metrics` only prints the heights of the capitals and of the umlauts.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const FAMILY = "Big Shoulders";
const WEIGHT = 800;
const OPTICAL_SIZE = 72;
const OUT = "src/lib/display-widths.ts";

/*
 * What a heading is set in: capitals only (text-transform: uppercase, "ß"
 * becomes "SS"), the umlauts, figures, the space and the punctuation of a
 * title. A title with any other letter is not measured: it is set at the
 * size of the scale and wraps by itself (src/lib/display-type.ts).
 */
const LETTERS = [
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  ..."ÄÖÜ",
  ..."0123456789",
  ..." \u00a0-–—.,:;!?&/()+%'’\"„“”·",
];
/** Kerning below this, in thousandths of an em, is the rounding of a width. */
const LEAST_KERNING = 3;

/** The file of the font's Latin part, from the CSS of the build. */
const fontFile = () => {
  const chunks = join(".next", "static", "chunks");
  for (const name of readdirSync(chunks)) {
    if (!name.endsWith(".css")) continue;
    const css = readFileSync(join(chunks, name), "utf8");
    for (const [face] of css.matchAll(/@font-face\{[^}]*\}/g)) {
      if (!face.includes(`font-family:${FAMILY};`)) continue;
      // The Latin part is the one with the basic letters, "U+??" (0-FF).
      if (!/unicode-range:U\+(\?\?|0+-0*FF)/i.test(face)) continue;
      const url = face.match(/url\(([^)]+)\)/)?.[1];
      if (url) return join(chunks, url);
    }
  }
  throw new Error(
    `No ${FAMILY} in .next/static/chunks/*.css: run "npm run build" first.`,
  );
};

const font = readFileSync(fontFile()).toString("base64");
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(`<!doctype html><style>
  @font-face {
    font-family: Display;
    src: url(data:font/woff2;base64,${font}) format("woff2");
    font-weight: 100 900;
  }
  span {
    position: absolute;
    font: ${WEIGHT} 1000px Display;
    font-variation-settings: "opsz" ${OPTICAL_SIZE};
    font-kerning: normal;
    line-height: 1;
    white-space: pre;
  }
</style><body></body>`);
await page.evaluate(
  ([weight]) => document.fonts.load(`${weight} 1000px Display`, "AÖ1"),
  [WEIGHT],
);

if (process.argv.includes("--metrics")) {
  // Heights above the baseline, in ems: from the ink of a letter on a canvas.
  const metrics = await page.evaluate(
    ([weight, opsz]) => {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      if (!context) return null;
      canvas.style.fontVariationSettings = `"opsz" ${opsz}`;
      document.body.append(canvas);
      context.font = `${weight} 1000px Display`;
      const ink = (text) => {
        const box = context.measureText(text);
        return {
          above: box.actualBoundingBoxAscent / 1000,
          below: box.actualBoundingBoxDescent / 1000,
        };
      };
      const font = context.measureText("H");
      return {
        capital: ink("H"),
        round: ink("O"),
        umlauts: { Ä: ink("Ä"), Ö: ink("Ö"), Ü: ink("Ü") },
        accents: { É: ink("É"), Å: ink("Å"), Ñ: ink("Ñ") },
        below: { Q: ink("Q"), J: ink("J"), comma: ink(","), paren: ink("(") },
        figures: ink("1989"),
        fontBox: {
          ascent: font.fontBoundingBoxAscent / 1000,
          descent: font.fontBoundingBoxDescent / 1000,
        },
      };
    },
    [WEIGHT, OPTICAL_SIZE],
  );
  console.log(JSON.stringify(metrics, null, 2));
  await browser.close();
  process.exit(0);
}

const measured = await page.evaluate(
  ([letters, least]) => {
    const span = document.createElement("span");
    document.body.append(span);
    const width = (text) => {
      span.textContent = text;
      return span.getBoundingClientRect().width;
    };
    // A space alone has a width too, but between two letters it is surer.
    const edge = width("HH");
    const advances = {};
    for (const letter of letters) {
      advances[letter] = Math.round(width(`H${letter}H`) - edge);
    }
    // Kerning: how much nearer or farther two letters stand than alone.
    const kerning = {};
    for (const first of letters) {
      for (const second of letters) {
        const pair = Math.round(
          width(`H${first}${second}H`) -
            edge -
            advances[first] -
            advances[second],
        );
        if (Math.abs(pair) >= least) kerning[first + second] = pair;
      }
    }
    return { advances, kerning, edge: Math.round(edge / 2) };
  },
  [LETTERS, LEAST_KERNING],
);
await browser.close();

const table = (entries) =>
  Object.entries(entries)
    .map(([key, value]) => `  ${JSON.stringify(key)}: ${value},`)
    .join("\n");

writeFileSync(
  OUT,
  `/*
 * Written by scripts/display-widths.mjs — do not edit by hand. The letters
 * of the display font (${FAMILY}, weight ${WEIGHT}, optical size
 * ${OPTICAL_SIZE}) as a browser sets them, in thousandths of an em: how far each
 * letter moves the line on, and how much nearer (below zero) or farther two
 * letters stand together than apart. src/lib/display-type.ts reads them.
 */

/** The advance of each letter a heading is set in. */
export const ADVANCES: Readonly<Record<string, number>> = {
${table(measured.advances)}
};

/** The kerning of the pairs that have one. */
export const KERNING: Readonly<Record<string, number>> = {
${table(measured.kerning)}
};
`,
);
console.log(
  `${OUT}: ${Object.keys(measured.advances).length} letters, ${Object.keys(measured.kerning).length} pairs with kerning; "H" is ${measured.edge}/1000 em wide.`,
);

/*
 * How wide a title is in the display font, known on the server (decision
 * 16, session 80). Big Shoulders is set in capitals at one weight and one
 * optical size, so a title's width is a sum of its letters, in ems:
 * src/lib/display-widths.ts has them, measured from the font itself
 * (scripts/display-widths.mjs).
 *
 * Two things rest on it, both without a script in the browser:
 * - the title of an inner page stands in one line across the column where
 *   it fits (PageIntro, `title-fit` in globals.css): its size is the
 *   column's width divided by the title's width in ems;
 * - the words of a first screen's title keep their widths whatever font
 *   draws them (Words `sized`): when the font arrives after the first
 *   paint, no word moves and no line breaks anew — no layout shift.
 */
import { ADVANCES, KERNING } from "./display-widths";

/**
 * A place where a word may be broken with a hyphen, typed by an editor
 * ("Datenschutz\u00ADerklärung"): no width of its own.
 */
const SOFT_HYPHEN = "\u00AD";

/** The text as a heading shows it: capitals, "ß" as "SS". */
const shown = (text: string) => text.replaceAll(SOFT_HYPHEN, "").toUpperCase();

/** The space between two words of a title, in ems. */
export const WORD_SPACE = (ADVANCES[" "] ?? 0) / 1000;

/**
 * The width of a text in the display font, in ems; null when it has a
 * letter the table does not know (an accent, another script).
 */
export function displayEm(text: string): number | null {
  const letters = [...shown(text)];
  let width = 0;
  for (const [index, letter] of letters.entries()) {
    const advance = ADVANCES[letter];
    if (advance === undefined) return null;
    width += advance;
    const before = letters[index - 1];
    if (before !== undefined) width += KERNING[before + letter] ?? 0;
  }
  return width / 1000;
}

/** The words of a title, as Words splits them. */
export const titleWords = (text: string) =>
  text.split(/[ \t\n\r]+/).filter(Boolean);

/**
 * A word in the parts a line may break it into: after each hyphen that has
 * a letter behind it, as a browser does. "Made-to-measure" is three.
 */
export const wordParts = (word: string) => word.split(/(?<=-)(?=[^-])/);

export type TitleMeasure = {
  /** Each word, part by part: the text of a part and its width in ems. */
  words: { text: string; em: number }[][];
  /** The whole title in one line: the words and the spaces between them. */
  line: number;
  /**
   * The widest piece a line cannot break: a title is never set larger than
   * this one fits. A part of a word; with `flowing`, also what stands
   * before or after a soft hyphen, with the hyphen the break shows.
   */
  widest: number;
};

const round = (value: number) => Math.round(value * 1000) / 1000;

/**
 * A title's measure; null for an empty one or one with an unknown letter.
 * `flowing` is for a title set as running text, not word by word (a legal
 * page, a job): there the browser may break at a soft hyphen.
 */
export function measureTitle(
  text: string,
  { flowing = false }: { flowing?: boolean } = {},
): TitleMeasure | null {
  const hyphen = (ADVANCES["-"] ?? 0) / 1000;
  const words: TitleMeasure["words"] = [];
  let line = 0;
  let widest = 0;
  for (const word of titleWords(text)) {
    const whole = displayEm(word);
    if (whole === null) return null;
    const parts = wordParts(word);
    const measured = parts.map((part) => ({
      text: part,
      em: displayEm(part) ?? 0,
    }));
    // What the letters at a joint stand nearer goes to the part before it,
    // so the parts together are as wide as the word.
    const alone = measured.reduce((sum, part) => sum + part.em, 0);
    const first = measured[0];
    if (first) first.em += whole - alone;
    for (const part of measured) {
      part.em = round(part.em);
      const pieces = flowing ? part.text.split(SOFT_HYPHEN) : [part.text];
      if (pieces.length === 1) {
        widest = Math.max(widest, part.em);
        continue;
      }
      for (const [index, piece] of pieces.entries()) {
        const last = index === pieces.length - 1;
        widest = Math.max(
          widest,
          round((displayEm(piece) ?? 0) + (last ? 0 : hyphen)),
        );
      }
    }
    words.push(measured);
    line += whole;
  }
  if (words.length === 0) return null;

  return {
    words,
    line: round(line + (words.length - 1) * WORD_SPACE),
    widest,
  };
}

/**
 * Whether a capital with dots above it can stand in a second line: the
 * dots of Ä, Ö and Ü rise 0.95 em above their line, more than the tight
 * line height of the display size (0.88) leaves, and would touch the
 * letters above. A title whose only umlauts are in its first word is safe,
 * however it wraps: "Möbel nach Maß …".
 */
export function hasLateUmlaut(text: string): boolean {
  return titleWords(text)
    .slice(1)
    .some((word) => /[ÄÖÜ]/.test(shown(word)));
}

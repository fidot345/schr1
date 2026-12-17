import {
  Albert_Sans,
  Hanken_Grotesk,
  Instrument_Serif,
  Newsreader,
} from "next/font/google";

/*
 * The fonts of the style page /dev/stil, and of that page only: the site
 * keeps Zilla Slab and Atkinson Hyperlegible Next until B2. next/font
 * fetches the files while the page is built and serves them from our own
 * domain; the browser never asks Google (AGENTS.md rule 6). All four are
 * under the SIL Open Font License 1.1 (docs/credits.md).
 *
 * Each font sets a custom property on the element that gets its
 * `variable` class; stil.module.css picks the pair from them.
 *
 * Pair 1 (docs/upgrade-brief.md, `<concept>`): Albert Sans, a variable
 * grotesk, light for display and headings, with Instrument Serif Italic
 * for the few italic words.
 */
export const albertSans = Albert_Sans({
  subsets: ["latin"],
  variable: "--stil-albert",
  display: "swap",
});

export const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  variable: "--stil-instrument",
  display: "swap",
});

/*
 * Pair 2: Hanken Grotesk, a quieter and slightly narrower grotesk, with
 * Newsreader Italic, a text serif whose optical-size axis draws it finer
 * at display sizes.
 */
export const hankenGrotesk = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--stil-hanken",
  display: "swap",
});

export const newsreader = Newsreader({
  subsets: ["latin"],
  style: "italic",
  axes: ["opsz"],
  variable: "--stil-newsreader",
  display: "swap",
});

/** The classes that make the four fonts available under the page's root. */
export const fontVariables = [
  albertSans.variable,
  instrumentSerif.variable,
  hankenGrotesk.variable,
  newsreader.variable,
].join(" ");

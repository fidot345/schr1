/**
 * How a block moves, AGENTS.md rule 13: the value of its data-motion
 * attribute. The look and the settings live in one place, globals.css
 * ("Motion on a page" and the --motion-* tokens). A block without it or
 * with reduced motion simply stands, and so does every block without
 * JavaScript.
 *
 * As the page opens, for its first screen, which must not wait for a
 * scroll (only CSS):
 * enter:         the block appears, rising a little;
 * enter-stagger: its children appear one after the other;
 * enter-words:   the words of the first screen's title appear one after
 *                the other (ui/Words.tsx).
 *
 * As the block comes into the window, for everything below; once, and
 * then it stays as it is (src/lib/reveal.ts says when):
 * reveal:   the block appears, rising a little;
 * stagger:  its children appear one after the other (a row, a grid);
 * each:     its children appear each on its own (one under the other);
 * lines:    the lines of a heading rise in from behind their mask
 *           (ui/Words.tsx);
 * open:     the photograph in the block opens from the bottom, and what
 *           is marked data-follows in the block follows it (ui/Photo.tsx);
 * parallax: a picture drawn in code drifts a little against the text,
 *           with the scroll (only CSS).
 *
 * Not on the header, the mobile bar, the wardrobe, the messages of a form
 * (errors, a failed sending) and the admin panel. SectionHeading and
 * CodeVisual take it as a prop: they stand in the wardrobe, too.
 */
export type Motion =
  | "enter"
  | "enter-stagger"
  | "enter-words"
  | "reveal"
  | "stagger"
  | "each"
  | "lines"
  | "open"
  | "parallax";

export const MOTIONS: readonly Motion[] = [
  "enter",
  "enter-stagger",
  "enter-words",
  "reveal",
  "stagger",
  "each",
  "lines",
  "open",
  "parallax",
];

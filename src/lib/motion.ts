/**
 * How a block moves, AGENTS.md rule 13: the value of its data-motion
 * attribute. The look and the settings live in one place, globals.css
 * ("Motion on a page" and the --motion-* tokens); there it is only CSS, so
 * a block without it or with reduced motion simply stands, and without
 * JavaScript it appears all the same.
 *
 * As the page opens, for its first screen, which must not wait for a scroll:
 * enter:         the block appears, rising a little;
 * enter-stagger: its children appear one after the other.
 *
 * As the block scrolls into view, for everything below:
 * reveal:   the block appears, rising a little;
 * stagger:  its children appear one after the other (a row, a grid);
 * each:     its children appear each on its own (one under the other);
 * parallax: a picture drawn in code drifts a little against the text.
 *
 * Not on the header, the mobile bar, the wardrobe, the messages of a form
 * (errors, a failed sending) and the admin panel. SectionHeading and
 * CodeVisual take it as a prop: they stand in the wardrobe, too.
 */
export type Motion =
  | "enter"
  | "enter-stagger"
  | "reveal"
  | "stagger"
  | "each"
  | "parallax";

export const MOTIONS: readonly Motion[] = [
  "enter",
  "enter-stagger",
  "reveal",
  "stagger",
  "each",
  "parallax",
];

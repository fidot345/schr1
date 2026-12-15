/**
 * How a block moves as it scrolls into view, AGENTS.md rule 13: the value
 * of its data-motion attribute. The look and the settings live in one
 * place, globals.css ("Motion on scroll" and the --motion-* tokens); there
 * it is only CSS, so a block without it, without JavaScript or with reduced
 * motion simply stands.
 *
 * reveal:   the block appears, rising a little;
 * stagger:  its children appear one after the other (a list, a grid);
 * parallax: a picture drawn in code drifts a little against the text.
 *
 * Not on the pages with a form (/anfrage, /kontakt, /karriere and a job),
 * the legal pages, the first screen of a page, the header, the footer or
 * the mobile bar: shared components take it as a prop and move only where
 * a page asks for it.
 */
export type Motion = "reveal" | "stagger" | "parallax";

export const MOTIONS: readonly Motion[] = ["reveal", "stagger", "parallax"];

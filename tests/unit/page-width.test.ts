import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/*
 * No page is wider than its window. tests/e2e/page-width.spec.ts and
 * scripts/sweep.mjs look at windows of whole CSS pixels; a real window at a
 * display scale of 150 % is 1264.67 px wide, and there a box that a script
 * made 1265 px wide gave the home page a horizontal scrollbar (session 76,
 * scripts/measure-width.mjs shows it in the installed Chrome). Since
 * session 77 the 3D scene is held by the browser (position: sticky), and
 * no script sets a width in pixels round it: that box is gone for good.
 */

const css = readFileSync("src/app/(frontend)/globals.css", "utf8");

/** The body of the rule that starts with `selector`. */
const rule = (selector: string) => {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) return "";
  return css.slice(start, css.indexOf("\n  }\n", start));
};

describe("the width of the page", () => {
  it("holds the 3D scene with the browser's sticky, on a phone and on a computer", () => {
    expect(rule('[data-scene-pin="phone"]')).toMatch(/position:\s*sticky;/);
    expect(rule('[data-scene-pin="desktop"]')).toMatch(/position:\s*sticky;/);
  });

  it("holds nothing and runs nothing with reduced motion, from the first paint", () => {
    // The server sends the panel; with reduced motion the still picture
    // takes its place once the page runs, and until then the page must not
    // be three screens longer (review of session 77).
    const reduced = css.slice(
      css.indexOf(
        "@media (prefers-reduced-motion: reduce) {\n    [data-scene-run]",
      ),
    );
    expect(reduced).toMatch(/\[data-scene-run\] \{\s*display: none;/);
    expect(reduced).toMatch(/\[data-scene-pin\] \{\s*position: static;/);
  });

  it("gives no box round the scene a width of its own", () => {
    expect(css).not.toContain(".pin-spacer");
    for (const selector of [
      '[data-scene-pin="phone"]',
      '[data-scene-pin="desktop"]',
      '[data-scene-run="phone"]',
      '[data-scene-run="desktop"]',
    ]) {
      expect(rule(selector), selector).not.toMatch(/\bwidth:/);
    }
  });
});

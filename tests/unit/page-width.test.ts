import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/*
 * No page is wider than its window. tests/e2e/page-width.spec.ts and
 * scripts/sweep.mjs look at windows of whole CSS pixels; a real window at a
 * display scale of 150 % is 1264.67 px wide, and there a box that a script
 * made 1265 px wide gave the home page a horizontal scrollbar (session 76,
 * scripts/measure-width.mjs shows it in the installed Chrome). Here: the
 * rule that keeps that box inside its place stands.
 */

const css = readFileSync("src/app/(frontend)/globals.css", "utf8");

describe("the width of the page", () => {
  it("keeps the box round the pinned 3D scene inside its place", () => {
    expect(css).toMatch(/\.pin-spacer\s*\{\s*max-width:\s*100%;\s*\}/);
  });
});

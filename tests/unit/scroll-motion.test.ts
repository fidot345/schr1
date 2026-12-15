import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MOTIONS } from "@/lib/motion";

/*
 * Motion on scroll, AGENTS.md rule 13 and BRIEF.md "Движение": blocks
 * marked with data-motion appear (and pictures drift) as they scroll into
 * view, in CSS alone. What the browser does with it is in
 * tests/e2e/scroll-motion.spec.ts; here: the rules stand where they must.
 */

const css = readFileSync("src/app/(frontend)/globals.css", "utf8");

/** Every .ts and .tsx file under `dir`. */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

/** The CSS from the keyframes of the motion to the safety net below them. */
const motionCss = css.slice(
  css.indexOf("@keyframes motion-reveal"),
  css.indexOf("Safety net for prefers-reduced-motion"),
);

describe("motion on scroll", () => {
  it("uses only the motions of src/lib/motion.ts, each with its rule", () => {
    const used = new Set(
      sourceFiles("src").flatMap((file) =>
        [...readFileSync(file, "utf8").matchAll(/data-motion="([^"]*)"/g)].map(
          (match) => match[1],
        ),
      ),
    );

    expect(used.size).toBeGreaterThan(0);
    for (const motion of used) {
      expect(MOTIONS).toContain(motion);
    }
    for (const motion of MOTIONS) {
      expect(motionCss).toContain(`[data-motion="${motion}"]`);
    }
  });

  it("moves only on a screen, without reduced motion, where CSS ties it to the scroll", () => {
    const gate = motionCss.indexOf(
      "@media screen and (prefers-reduced-motion: no-preference)",
    );
    const supports = motionCss.indexOf(
      "@supports (animation-timeline: view())",
    );
    const firstRule = motionCss.indexOf("[data-motion=");

    expect(gate).toBeGreaterThan(0);
    expect(supports).toBeGreaterThan(gate);
    expect(firstRule).toBeGreaterThan(supports);
    // Outside the gate nothing hides a block: no JavaScript is needed to see it.
    expect(css.slice(0, css.indexOf("@keyframes motion-reveal"))).not.toMatch(
      /\[data-motion/,
    );
  });

  it("animates only opacity and translate, so the layout never shifts", () => {
    const properties = [
      ...motionCss.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g),
    ].flatMap(([, body]) =>
      [...body.matchAll(/^\s*([a-z-]+):/gm)].map((match) => match[1]),
    );

    expect(new Set(properties)).toEqual(new Set(["opacity", "translate"]));
  });

  it("takes its distances, shifts and curve from the --motion-* tokens", () => {
    const theme = css.slice(css.indexOf("@theme static {"));
    for (const token of [
      "--motion-start",
      "--motion-distance",
      "--motion-stagger",
      "--motion-shift",
      "--motion-parallax",
      "--motion-ease",
    ]) {
      expect(theme.slice(0, theme.indexOf("\n}"))).toMatch(
        new RegExp(`^\\s*${token}:`, "m"),
      );
    }
    // No number of its own, apart from the md breakpoint of the stagger.
    const rules = motionCss
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace("@media (width >= 48rem)", "");
    expect(rules).not.toMatch(/\d(px|rem|em|ms|s|%|vh)/);
    expect(rules).not.toMatch(/cubic-bezier/);
  });

  it("leaves the forms, the legal pages, first screens and the page shell at rest", () => {
    const still = [
      "src/components/careers",
      "src/components/contact",
      "src/components/request",
      "src/components/form",
      "src/components/legal",
      "src/components/errors",
      "src/components/layout",
      "src/components/wardrobe",
      "src/components/home/Hero.tsx",
      "src/components/services/ServiceIntro.tsx",
      "src/components/projects/ProjectIntro.tsx",
      "src/components/about/AboutIntro.tsx",
      "src/components/ui/TiltVisual.tsx",
      "src/app/(frontend)/[locale]/(site)/anfrage",
      "src/app/(frontend)/[locale]/(site)/kontakt",
      "src/app/(frontend)/[locale]/(site)/karriere",
      "src/app/(frontend)/[locale]/(site)/impressum",
      "src/app/(frontend)/[locale]/(site)/datenschutz",
      "src/app/(payload)",
    ].flatMap((path) =>
      statSync(path).isDirectory() ? sourceFiles(path) : [path],
    );

    const moving = still.filter((file) =>
      /data-motion|\breveal\b|\bparallax\b/.test(readFileSync(file, "utf8")),
    );
    expect(moving).toEqual([]);
  });
});

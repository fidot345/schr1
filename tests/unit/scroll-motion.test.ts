import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MOTIONS } from "@/lib/motion";

/*
 * Motion on a page, AGENTS.md rule 13 and BRIEF.md "Движение": blocks
 * marked with data-motion appear as the page opens (its first screen) or
 * once as they come into the window (src/lib/reveal.ts says when), and
 * pictures drift. What the browser does with it is in
 * tests/e2e/scroll-motion.spec.ts; here: the rules stand where they must.
 */

const css = readFileSync("src/app/(frontend)/globals.css", "utf8");
const script = readFileSync("src/lib/reveal.ts", "utf8");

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
  css.indexOf("@keyframes motion-enter"),
  css.indexOf("Safety net for prefers-reduced-motion"),
);

describe("motion on a page", () => {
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

  it("moves only on a screen and without reduced motion; with the scroll only the drift of a photo, where CSS ties it", () => {
    const gate = motionCss.indexOf(
      "@media screen and (prefers-reduced-motion: no-preference)",
    );
    const supports = motionCss.indexOf(
      "@supports (animation-timeline: view())",
    );
    const firstRule = motionCss.indexOf("[data-motion=");

    expect(gate).toBeGreaterThan(0);
    expect(firstRule).toBeGreaterThan(gate);
    expect(supports).toBeGreaterThan(gate);
    // A block appears by the clock, once. Only the layer of a photo that
    // drifts follows the scroll (decision 13, session 78), on a timeline
    // of its own frame; the drift of the drawings in code went with them.
    expect(motionCss).not.toContain('[data-motion="parallax"]');
    expect(motionCss.match(/^\s*animation-timeline:/gm)).toHaveLength(1);
    const drift = motionCss.slice(supports);
    expect(drift).toMatch(
      /\.photo\[data-drift\] \{\s*view-timeline: --photo-drift block;/,
    );
    expect(drift).toMatch(
      /\.photo\[data-drift\] \.photo-drift \{[^}]*animation: motion-drift linear both;\s*animation-timeline: --photo-drift;/,
    );
    // The drift moves translate only.
    const keyframes =
      motionCss.match(/@keyframes motion-drift \{[\s\S]*?\n\}/)?.[0] ?? "";
    expect(
      keyframes.match(/^\s+(\w[\w-]*):/gm)?.map((line) => line.trim()),
    ).toEqual(["translate:", "translate:"]);
    expect(motionCss.slice(gate, supports)).toMatch(
      /\[data-motion="(reveal|stagger|each)"\]/,
    );
    // Outside the gate nothing hides a block.
    expect(css.slice(0, css.indexOf("@keyframes motion-enter"))).not.toMatch(
      /\[data-motion/,
    );
  });

  it("hides a block only where the script has said it waits: without JavaScript every block stands", () => {
    const rules = motionCss.replace(/\/\*[\s\S]*?\*\//g, "");
    // Hidden is: not opaque, or moved out behind the mask of its frame.
    const hiding = [
      ...rules.matchAll(
        /([^{}]+)\{[^{}]*\b(?:opacity: 0|transform: translateY\(-?\d+%\));[^{}]*\}/g,
      ),
    ]
      .map(([, selector]) => selector.trim())
      .filter((selector) => selector !== "from");

    // A block, the words of a heading, the two layers of a photo and what
    // stands under it.
    expect(hiding).toHaveLength(5);
    for (const selector of hiding.flatMap((group) => group.split(","))) {
      expect(selector).toContain('[data-motion-state="waiting"]');
    }
    // The states of the script are the states of the rules.
    for (const state of ["waiting", "appearing"]) {
      expect(script).toContain(`"${state}"`);
      expect(motionCss).toContain(`[data-motion-state="${state}"]`);
    }
    expect(script).toContain('"data-motion-state"');
    expect(script).toContain('"motion-reveal"');
    // It runs on every page of the site.
    expect(
      readFileSync("src/app/(frontend)/[locale]/layout.tsx", "utf8"),
    ).toContain("<ScrollReveal />");
  });

  it("lets a block appear once and leaves nothing on it: no forwards fill, no loop, the state taken off", () => {
    const appearing =
      motionCss.match(
        /\[data-motion-state="appearing"\] \{[^{}]*animation: ([^;]+);/,
      )?.[1] ?? "";

    expect(appearing).toMatch(/^motion-reveal var\(--motion-duration\)/);
    expect(appearing).toMatch(/backwards$/);
    expect(motionCss).not.toMatch(/infinite|alternate/);
    expect(script).toMatch(/removeAttribute\(STATE\)/);
    // Ended or cut short, the state goes: a block with several parts (the
    // words of a heading, the layers of a photo) waits for all of them,
    // whichever way each `finished` settles.
    expect(script).toMatch(
      /Promise\.allSettled\(appearing\.map\(\(\{ finished \}\) => finished\)\)\.then\(done\)/,
    );
    // The settings live in CSS: the script holds no time and no distance.
    expect(script.replace(/\/\*[\s\S]*?\*\//g, "")).not.toMatch(
      /\d\s*(ms|rem|em)\b|cubic-bezier/,
    );
  });

  it("animates only opacity, translate and transform, so the layout never shifts", () => {
    const properties = [
      ...motionCss.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g),
    ].flatMap(([, body]) =>
      [...body.matchAll(/^\s*([a-z-]+):/gm)].map((match) => match[1]),
    );

    expect(new Set(properties)).toEqual(
      new Set(["opacity", "translate", "transform"]),
    );
    // What waits is prepared with the same three, and with nothing that
    // makes the browser lay the page out or paint it anew.
    const waiting = [
      ...motionCss
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .matchAll(/\[data-motion-state="waiting"\][^{}]*\{([^{}]*)\}/g),
    ].flatMap(([, body]) =>
      [...body.matchAll(/^\s*([a-z-]+):/gm)].map((match) => match[1]),
    );
    expect(new Set(waiting)).toEqual(
      new Set(["opacity", "translate", "transform"]),
    );
  });

  it("gives layers only to the waiting blocks within a screen of the window", () => {
    // Session 77 (docs/review-s76.md П8): will-change for every waiting
    // block of a page cost memory and bought no frame; the script marks
    // the blocks that are about to come in (data-motion-soon).
    const rules = [
      ...motionCss
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .matchAll(/([^{}]*)\{([^{}]*will-change[^{}]*)\}/g),
    ];
    expect(rules.length).toBeGreaterThan(0);
    for (const [, selector] of rules) {
      // Commas inside :is() part no selectors.
      for (const part of selector.replace(/\([^)]*\)/g, "()").split(",")) {
        expect(part).toContain("[data-motion-soon]");
      }
    }
  });

  it("keeps a block on its way out of the browser's scroll anchoring", () => {
    // Firefox holds the page by a block where it is drawn, shifted: laid
    // out anew later, the page jumped back by the shift (session 76;
    // tests/e2e/browsers.spec.ts shows it in the browser).
    expect(motionCss).toMatch(
      /\[data-motion-state\]\s*\{\s*overflow-anchor:\s*none;\s*\}/,
    );
  });

  it("keeps the blocks of the first screen out of it too", () => {
    // They appear by CSS alone, with no state to hang the rule on; in
    // Firefox a scroll in the first 0.6 s and a new layout after it took
    // the window back by their shift (session 77).
    expect(motionCss).toMatch(
      /\[data-motion="enter"\],\s*\[data-motion="enter-stagger"\] > \*,\s*\[data-motion="enter-words"\]\s*\{\s*overflow-anchor:\s*none;\s*\}/,
    );
  });

  it("takes its times, shifts and curve from the --motion-* tokens", () => {
    const theme = css.slice(css.indexOf("@theme static {"));
    for (const token of [
      "--motion-duration",
      "--motion-delay",
      "--motion-rise",
      "--motion-line-delay",
      "--motion-open",
      "--motion-settle",
      "--motion-follow",
      "--motion-follow-delay",
      "--motion-arrive",
      "--motion-word-delay",
      "--motion-enter-opacity",
      "--motion-shift",
      "--motion-drift",
      "--motion-ease",
    ]) {
      expect(theme.slice(0, theme.indexOf("\n}"))).toMatch(
        new RegExp(`^\\s*${token}:`, "m"),
      );
    }
    // The scroll distances of the old motion are gone with it.
    expect(css).not.toMatch(/--motion-(start|distance|stagger|from)\b/);
    // No number of its own, apart from the md breakpoint of the stagger.
    const rules = motionCss
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace("@media (width >= 48rem)", "");
    expect(rules).not.toMatch(/\d(px|rem|em|ms|s|vh)/);
    // A share of its own size is no setting: a line or a photo starts
    // wholly behind its mask (a line a little further, for its descenders).
    expect(new Set(rules.match(/\d+%/g))).toEqual(new Set(["100%", "115%"]));
    expect(rules).not.toMatch(/cubic-bezier/);
  });

  it("keeps the motion soft: 500 to 700ms, at most 24px, a photo's drift at most 8 % of its frame", () => {
    const token = (name: string) =>
      css.match(new RegExp(`^\\s*${name}: ([^;]+);`, "m"))?.[1] ?? "";
    const px = (name: string) => Number.parseFloat(token(name)) * 16;

    expect(token("--motion-duration")).toMatch(/^\d+ms$/);
    const duration = Number.parseFloat(token("--motion-duration"));
    expect(duration).toBeGreaterThanOrEqual(500);
    expect(duration).toBeLessThanOrEqual(700);
    // A line of a heading and a photograph come from behind a mask and
    // take longer for it, but not long (Fedor's decision 11).
    for (const name of ["--motion-rise", "--motion-open"]) {
      expect(token(name)).toMatch(/^\d+ms$/);
      expect(Number.parseFloat(token(name))).toBeGreaterThan(duration);
      expect(Number.parseFloat(token(name))).toBeLessThanOrEqual(1200);
    }

    expect(token("--motion-shift")).toMatch(/rem$/);
    expect(px("--motion-shift")).toBeGreaterThanOrEqual(16);
    expect(px("--motion-shift")).toBeLessThanOrEqual(24);
    // A share of the frame above and below: it lags by twice that.
    const drift = Number(token("--motion-drift"));
    expect(drift).toBeGreaterThan(0);
    expect(2 * drift).toBeLessThanOrEqual(0.08);

    // Ease-out without a bounce: both handles within 0 and 1.
    const [x1 = -1, y1 = -1, x2 = -1, y2 = -1] = (
      token("--motion-ease").match(/[\d.-]+/g) ?? []
    )
      .filter((part) => part !== "-")
      .map(Number);
    for (const value of [x1, y1, x2, y2]) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    }
    expect(y1).toBeGreaterThan(x1);
    expect(y2).toBeGreaterThan(x2);
  });

  it("never starts the first screen from nothing: it is painted with the first frame", () => {
    const opacity = Number(css.match(/--motion-enter-opacity: ([\d.]+);/)?.[1]);
    expect(opacity).toBeGreaterThan(0);
    expect(opacity).toBeLessThan(1);
    expect(motionCss).toMatch(
      /@keyframes motion-enter \{\s*from \{\s*opacity: var\(--motion-enter-opacity\)/,
    );
  });

  it("opens every page with its first screen appearing", () => {
    // The home page: the words of its title arrive one after another.
    expect(readFileSync("src/components/home/Hero.tsx", "utf8")).toContain(
      'data-motion="enter-words"',
    );
    // Every other page opens with PageIntro (session 77): its title word
    // by word, or as a whole where it cannot be split, the rest after it.
    const intro = readFileSync("src/components/ui/PageIntro.tsx", "utf8");
    expect(intro).toContain('data-motion="enter-words"');
    expect(intro).toContain('data-motion="enter"');
    for (const file of [
      "src/components/services/ServiceList.tsx",
      "src/components/services/ServiceIntro.tsx",
      "src/components/projects/ProjectList.tsx",
      "src/components/projects/ProjectIntro.tsx",
      "src/components/about/AboutIntro.tsx",
      "src/components/careers/CareersIntro.tsx",
      "src/components/careers/JobIntro.tsx",
      "src/components/contact/ContactDetails.tsx",
      "src/components/legal/LegalPage.tsx",
      "src/components/errors/PageNotFound.tsx",
      "src/components/sections/ThanksPage.tsx",
      "src/app/(frontend)/[locale]/(site)/anfrage/page.tsx",
    ]) {
      expect(readFileSync(file, "utf8"), file).toContain("<PageIntro");
    }
    for (const file of [
      "src/app/(frontend)/[locale]/(site)/anfrage/danke/page.tsx",
      "src/app/(frontend)/[locale]/(site)/karriere/danke/page.tsx",
    ]) {
      expect(readFileSync(file, "utf8"), file).toContain("<ThanksPage");
    }
  });

  it("leaves the header, the mobile bar, the wardrobe, form messages and the admin panel at rest", () => {
    const still = [
      "src/components/layout/Header.tsx",
      "src/components/layout/LocaleSwitcher.tsx",
      "src/components/layout/MobileActionBar.tsx",
      "src/components/layout/MobileMenu.tsx",
      "src/components/layout/SkipLink.tsx",
      "src/components/layout/VacationBanner.tsx",
      "src/components/wardrobe",
      "src/components/form",
      "src/components/admin",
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

describe("a photograph that opens", () => {
  it("settles in a card and by itself: the rule goes by the layer inside the photo", () => {
    // Review of session 75: the rule asked for a .photo inside the block
    // that opens, and a photo that opens by itself is that block.
    const settles = [...css.matchAll(/([^{}]+)\{[^{}]*motion-settle[^{}]*\}/g)]
      .map(([, selector]) => selector.replace(/\/\*[\s\S]*?\*\//g, "").trim())
      .filter((selector) => selector.includes("data-motion"));

    expect(settles).toEqual([
      '[data-motion="open"][data-motion-state="appearing"] .photo-inner img',
    ]);
  });
});

describe("the hover color", () => {
  const utility = css.match(/@utility soft-colors \{[\s\S]*?\n\}/)?.[0] ?? "";

  it("changes softly, in 150 to 300ms, and not with reduced motion", () => {
    const duration = Number(
      utility.match(/transition-duration: (\d+)ms;/)?.[1],
    );
    expect(duration).toBeGreaterThanOrEqual(150);
    expect(duration).toBeLessThanOrEqual(300);
    expect(utility.indexOf("transition-duration")).toBeGreaterThan(
      utility.indexOf("@media (prefers-reduced-motion: no-preference)"),
    );
    expect(css).toMatch(/\n {2}a,\n {2}button \{\s*@apply soft-colors;/);
  });

  it("moves only colors, so the focus ring is there at once", () => {
    const properties = utility.match(/transition-property:([^;]+);/)?.[1];
    expect(properties?.split(",").map((name) => name.trim())).toEqual([
      "color",
      "background-color",
      "border-color",
      "text-decoration-color",
    ]);
  });
});

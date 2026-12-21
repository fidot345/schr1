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

  it("moves only on a screen and without reduced motion, by the clock and not with the scroll", () => {
    const gate = motionCss.indexOf(
      "@media screen and (prefers-reduced-motion: no-preference)",
    );
    const firstRule = motionCss.indexOf("[data-motion=");

    expect(gate).toBeGreaterThan(0);
    expect(firstRule).toBeGreaterThan(gate);
    // A block appears by the clock, once; the drift of the drawings in
    // code, which followed the scroll, went with them in session 78.
    expect(motionCss).not.toMatch(/animation-timeline/);
    expect(motionCss).not.toContain('[data-motion="parallax"]');
    expect(motionCss.slice(gate)).toMatch(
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

    // A block, the words of a heading, and a photo with what stands under
    // it (decision 16: a photo waits unseen, it is not behind a mask).
    expect(hiding).toHaveLength(3);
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
      "--motion-follow",
      "--motion-follow-delay",
      "--motion-arrive",
      "--motion-word-delay",
      "--motion-enter-opacity",
      "--motion-shift",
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
    // A share of its own size is no setting: a line starts wholly behind
    // its mask — 135 % since decision 16: the dots of Ä, Ö and Ü stand
    // above the line's box in Big Shoulders and showed under the mask at
    // the 115 % of Albert Sans. A photo has no mask any more (decision
    // 16), so its 100 % went.
    expect(new Set(rules.match(/\d+%/g))).toEqual(new Set(["135%"]));
    // The scale a picture settled from went with the opening.
    expect(css).not.toContain("--motion-settle");
    expect(rules).not.toMatch(/cubic-bezier/);
  });

  it("keeps the motion soft: 500 to 700ms, at most 24px", () => {
    const token = (name: string) =>
      css.match(new RegExp(`^\\s*${name}: ([^;]+);`, "m"))?.[1] ?? "";
    const px = (name: string) => Number.parseFloat(token(name)) * 16;

    expect(token("--motion-duration")).toMatch(/^\d+ms$/);
    const duration = Number.parseFloat(token("--motion-duration"));
    expect(duration).toBeGreaterThanOrEqual(500);
    expect(duration).toBeLessThanOrEqual(700);
    // A line of a heading comes from behind a mask and takes longer for
    // it, but not long (Fedor's decision 11).
    expect(token("--motion-rise")).toMatch(/^\d+ms$/);
    expect(Number.parseFloat(token("--motion-rise"))).toBeGreaterThan(duration);
    expect(Number.parseFloat(token("--motion-rise"))).toBeLessThanOrEqual(1200);
    // The fade of a photograph, a switch of the lab since decision 17,
    // stays quick: 300 ms at most (decision 16;
    // it opened from behind a mask in 1100 ms before).
    expect(token("--motion-open")).toMatch(/^\d+ms$/);
    expect(Number.parseFloat(token("--motion-open"))).toBeGreaterThan(0);
    expect(Number.parseFloat(token("--motion-open"))).toBeLessThanOrEqual(300);

    expect(token("--motion-shift")).toMatch(/rem$/);
    expect(px("--motion-shift")).toBeGreaterThanOrEqual(16);
    expect(px("--motion-shift")).toBeLessThanOrEqual(24);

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
      // The menu over the whole window (decision 15): no reveal of its own,
      // only its 200 ms of opacity as it opens (globals.css, .site-menu).
      "src/components/layout/SiteMenu.tsx",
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

describe("a photograph below the first screen stands (decision 17, session 81)", () => {
  /** The rules of the motion for a block with a photo. */
  const rules = [
    ...motionCss
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .matchAll(/([^{}]+)\{([^{}]*)\}/g),
  ]
    .map(([, selector, body]) => ({ selector: selector.trim(), body }))
    .filter(({ selector }) => selector.includes('[data-motion="open"]'));
  const panel = readFileSync("src/components/lab/PerfLab.tsx", "utf8");

  it("neither hides nor moves the photo: only what follows it waits and appears", () => {
    // It opened from the bottom by two transforms until session 80, then
    // faded in by its opacity (decision 16); the measurement of session 81
    // found the fade worse in the first pass down, and it went (decision
    // 17). No rule of the site touches the photo's layers.
    expect(css).not.toMatch(/@keyframes motion-open\b/);
    expect(css).not.toMatch(/motion-open-stay|motion-settle/);
    expect(script).not.toMatch(/motion-open-stay|motion-settle/);
    expect(
      rules.filter(({ selector }) => /\.photo|\bimg\b/.test(selector)),
    ).toEqual([]);
    expect(motionCss.replace(/\/\*[\s\S]*?\*\//g, "")).not.toContain(
      ".photo-clip",
    );
    // The text of a card waits unseen and follows, filled only backwards.
    expect(
      rules
        .filter(({ selector }) => selector.includes('"waiting"'))
        .map(({ selector }) => selector),
    ).toEqual([
      '[data-motion="open"][data-motion-state="waiting"] [data-follows]',
    ]);
    const follows = rules.filter(({ body }) => body.includes("animation:"));
    expect(follows.map(({ selector }) => selector)).toEqual([
      '[data-motion="open"][data-motion-state="appearing"] [data-follows]',
    ]);
    expect(follows[0]?.body).toMatch(/motion-follow .*backwards;/s);
  });

  it("keeps the fade of session 80 as a switch of the lab panel, off by default", () => {
    // The switch the measurement used (decision 16): on, a photo appears by
    // its opacity alone in --motion-open, once; nothing else moves it.
    expect(panel).toMatch(
      /@keyframes motion-open \{ from \{ opacity: 0; \} \}/,
    );
    expect(panel).toContain(
      '[data-motion="open"][data-motion-state="appearing"] .photo-clip { animation: motion-open var(--motion-open) ease-out calc(var(--motion-index, 0) * var(--motion-delay)) backwards; }',
    );
    expect(panel).toContain(
      '[data-motion="open"][data-motion-state="waiting"] .photo-clip { opacity: 0; }',
    );
    // Without motion the switch does nothing either.
    expect(panel).toMatch(
      /photos: `@keyframes[^`]*@media screen and \(prefers-reduced-motion: no-preference\)/s,
    );
    const fade = panel.slice(
      panel.indexOf("photos: `"),
      panel.indexOf("`,", panel.indexOf("photos: `")),
    );
    expect(fade).not.toMatch(/transform|translate|scale|clip-path|mask/);
    expect(panel).toMatch(/choice\.photos \? RULES\.photos : ""/);
  });

  it("is never the photo of a first screen: PageIntro and the home page's first screen let theirs stand", () => {
    for (const file of [
      "src/components/ui/PageIntro.tsx",
      "src/components/home/Hero.tsx",
    ]) {
      const source = readFileSync(file, "utf8");
      const photo = source.match(/<Photo\b[^>]*\/>/s)?.[0] ?? "";
      expect(photo, file).toContain("first");
      expect(photo, file).not.toMatch(/\bopens\b/);
    }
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

import { expect, test } from "./support/test";

/*
 * The smoke for Firefox and WebKit (docs/upgrade-brief.md, A2 step 6):
 * every one of the 15 pages loads without an error in the console and
 * shows its H1. The whole suite runs in Chromium only; this file is the
 * one the other two browsers run too (playwright.config.ts).
 *
 * The page is taken down to its end and back, so what loads below the
 * first screen — the pictures, the prefetched links — has its chance to
 * fail. On the home page the test waits for the 3D scene: for its canvas,
 * or for the line in which the scene says why the still picture stays
 * (no graphics card, no WebGL, less motion asked for). A scene that
 * started and failed says so with a warning of its own, and that fails
 * the test.
 *
 * Of the console only errors count, and those warnings of the scene: a
 * browser's own warnings (its WebGL driver, a preload it did not use)
 * differ from one browser to the next and are looked at by hand in the
 * sweep.
 */

const SCENE = 'section[aria-labelledby="szene-titel"]';
/** Every line of src/components/wardrobe/scene-failure.tsx starts so. */
const SCENE_SAYS = "[wardrobe-scene]";
/** A scene that started and broke; "no-webgl2" is the browser's lack. */
const SCENE_BROKE = /^\[wardrobe-scene\] (no-context|context-lost|scene-error)/;

/** The 15 pages of docs/upgrade-brief.md. */
const PAGES = [
  "/",
  "/en",
  "/leistungen",
  "/leistungen/kuechen",
  "/referenzen",
  "/referenzen/wohnkueche-in-eiche",
  "/ueber-uns",
  "/karriere",
  "/karriere/schreiner",
  "/karriere/danke",
  "/anfrage",
  "/anfrage/danke",
  "/kontakt",
  "/impressum",
  "/datenschutz",
] as const;

for (const path of PAGES) {
  test(`${path} loads without an error and shows its H1`, async ({ page }) => {
    const errors: string[] = [];
    const sceneSaid: string[] = [];
    page.on("console", (message) => {
      const text = message.text();
      if (message.type() === "error") errors.push(`error: ${text}`);
      if (text.startsWith(SCENE_SAYS)) sceneSaid.push(text);
    });
    page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
    const failed: string[] = [];
    page.on("response", (response) => {
      if (response.status() >= 400) {
        failed.push(`${response.status()} ${response.url()}`);
      }
    });

    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("h1")).not.toBeEmpty();

    // Down the page a screen at a time, then back to the top.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight) {
        window.scrollTo({ top: y, behavior: "instant" });
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      window.scrollTo({ top: 0, behavior: "instant" });
    });
    // The home page: the scene is there, or has said why it is not.
    if ((await page.locator(SCENE).count()) > 0) {
      await expect
        .poll(
          async () =>
            (await page.locator(`${SCENE} canvas`).count()) > 0 ||
            sceneSaid.length > 0,
          { timeout: 30_000 },
        )
        .toBe(true);
      // Its first frames: a scene that cannot draw fails here.
      await page.locator(SCENE).scrollIntoViewIfNeeded();
      await page.waitForTimeout(1_500);
    }
    // What came into view has started to load by now.
    await page.waitForTimeout(500);

    expect(failed).toEqual([]);
    expect(errors).toEqual([]);
    expect(sceneSaid.filter((line) => SCENE_BROKE.test(line))).toEqual([]);
  });
}

/*
 * A block that has come to its place stays there when the page is laid
 * out anew (session 76). Firefox holds the page by a block where it is
 * drawn (scroll anchoring), and a block on its way is drawn up to 24 px
 * lower: when the 3D scene got ready or a component rendered again after
 * the block had appeared, the window went back by that shift under a
 * visitor who stood and read. globals.css keeps such a block out of the
 * anchoring ([data-motion-state], overflow-anchor). Without that rule
 * Firefox moves the window on each of these pages; Chromium and WebKit
 * stand either way and run the test for the day they do as Firefox does.
 *
 * The first screen comes in by CSS alone right after the load: the walk
 * starts when that has ended, and the first screen has a test of its own
 * below.
 */
const STANDING = ["/", "/leistungen", "/ueber-uns"] as const;

for (const path of STANDING) {
  test(`${path} stands when it is laid out anew after a block has appeared`, async ({
    page,
  }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1_500);

    const moved: string[] = [];
    for (let step = 1; step < 60; step++) {
      const end = await page.evaluate((step) => {
        window.scrollTo({
          top: step * window.innerHeight,
          behavior: "instant",
        });
        return (
          window.scrollY + window.innerHeight >=
          document.documentElement.scrollHeight - 1
        );
      }, step);
      // What came into the window has appeared and stands.
      await page.waitForFunction(
        () => !document.querySelector('[data-motion-state="appearing"]'),
      );
      await page.waitForTimeout(200);

      const [before, after] = await page.evaluate(async () => {
        const frames = () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          );
        const before = window.scrollY;
        // Laid out anew above the window, as when a component there
        // renders again: something comes into the page and leaves it.
        const mark = document.createElement("div");
        mark.style.position = "absolute";
        (document.querySelector("main") ?? document.body).prepend(mark);
        void document.documentElement.offsetHeight;
        await frames();
        mark.remove();
        void document.documentElement.offsetHeight;
        await frames();
        return [before, window.scrollY];
      });
      if (Math.abs(after - before) > 0.5) {
        moved.push(`${Math.round(before)} -> ${Math.round(after)}`);
      }
      if (end) break;
    }

    expect(moved).toEqual([]);
  });
}

/*
 * The first screen appears by CSS alone, with no state to hang the rule
 * above on, and a visitor may scroll while it does: in Firefox a scroll in
 * the first 0.6 s, and a new layout after it, took the window back by the
 * block's shift (on /anfrage 720 -> 698, docs/review-s76.md section 6).
 * globals.css keeps the blocks of the first screen out of the anchoring
 * (session 77). Without that rule Firefox moves the window here.
 */
/** Pages whose first screen has no photo: its shifted lead is what Firefox holds. */
const FIRST_SCREEN = ["/anfrage", "/leistungen", "/referenzen"] as const;

for (const path of FIRST_SCREEN) {
  test(`${path} stands after a scroll while its first screen still appears`, async ({
    page,
  }) => {
    await page.goto(path, { waitUntil: "commit" });
    // The first block of the first screen is drawn and on its way.
    await page.waitForFunction(() =>
      document
        .querySelector(
          '[data-motion="enter"], [data-motion="enter-stagger"] > *',
        )
        ?.getAnimations()
        .some((animation) => animation.playState === "running"),
    );
    const [before, after] = await page.evaluate(async () => {
      const frames = (count: number) =>
        new Promise<void>((resolve) => {
          const next = (left: number) =>
            left === 0
              ? resolve()
              : requestAnimationFrame(() => next(left - 1));
          next(count);
        });
      // A short scroll while the lead of the first screen is still on its
      // way, just past the title: the lead is the first thing in the
      // window, and Firefox holds the page by it. Without the rule this
      // put /anfrage and /leistungen back by 24 px (259 -> 235 at 1280 px).
      const lead = document.querySelector<HTMLElement>(
        '[data-intro-text] [data-motion="enter"]',
      );
      if (!lead) throw new Error("no lead in the first screen");
      window.scrollTo({ top: lead.offsetTop - 4, behavior: "instant" });
      await frames(2);
      // The first screen has come to its place.
      await new Promise((resolve) => setTimeout(resolve, 1200));
      const before = window.scrollY;
      // Laid out anew, as when a component renders again.
      const mark = document.createElement("div");
      mark.style.position = "absolute";
      (document.querySelector("main") ?? document.body).prepend(mark);
      void document.documentElement.offsetHeight;
      await frames(2);
      mark.remove();
      void document.documentElement.offsetHeight;
      await frames(2);
      return [before, window.scrollY];
    });
    expect(before).toBeGreaterThan(50);
    expect(Math.round(after)).toBe(Math.round(before));
  });
}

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

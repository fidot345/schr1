import { expect, test } from "./support/test";

/*
 * The smoke for Firefox and WebKit (docs/upgrade-brief.md, A2 step 6):
 * every one of the 15 pages loads without an error in the console and
 * shows its H1. The whole suite runs in Chromium only; this file is the
 * one the other two browsers run too (playwright.config.ts).
 *
 * The page is taken down to its end and back, so what loads below the
 * first screen — the pictures, the prefetched links, the 3D scene of the
 * home page — has its chance to fail. Errors only: a browser's own
 * warnings (its WebGL driver, a preload it did not use) differ from one
 * browser to the next and are looked at by hand in the sweep.
 */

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
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(`error: ${message.text()}`);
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
    // What came into view has started to load by now.
    await page.waitForTimeout(500);

    expect(failed).toEqual([]);
    expect(errors).toEqual([]);
  });
}

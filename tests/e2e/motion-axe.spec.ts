import { axeViolationsAsSeen } from "./support/page-checks";
import { expect, test } from "./support/test";

/*
 * axe with motion running (docs/upgrade-brief.md, defect 3): the other
 * page tests hold every block at rest and show it before axe looks
 * (axeViolations), so they never saw text that stays half transparent.
 * Here nothing is held: each page is checked as the visitor has it, once
 * it has opened and again at its end after a scroll down, each time after
 * the one second in which every motion comes to rest (BRIEF.md "Движение").
 */

/** The 15 pages of docs/upgrade-brief.md and the 404 page. */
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
  "/seite-gibt-es-nicht",
] as const;

/** Every motion has come to rest this long after it began, in ms. */
const AT_REST = 1000;

for (const { name, width, height } of [
  { name: "a computer", width: 1440, height: 900 },
  { name: "a phone", width: 390, height: 844 },
]) {
  test.describe(`axe with motion running on ${name}`, () => {
    test.use({ viewport: { width, height } });

    for (const path of PAGES) {
      test(`${path}: no violation as the page opens and at its end`, async ({
        page,
      }) => {
        await page.goto(path);
        await page.waitForLoadState("load");
        await page.waitForTimeout(AT_REST);
        expect(await axeViolationsAsSeen(page), "as the page opens").toEqual(
          [],
        );

        // Down the page as a visitor goes, a screen at a time.
        await page.evaluate(async () => {
          for (
            let y = 0;
            y < document.body.scrollHeight;
            y += window.innerHeight
          ) {
            window.scrollTo({ top: y, behavior: "instant" });
            await new Promise((resolve) => setTimeout(resolve, 100));
          }
          window.scrollTo({
            top: document.body.scrollHeight,
            behavior: "instant",
          });
          // The scroll has stopped once the page has shown where it is.
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          );
        });
        await page.waitForTimeout(AT_REST);
        // axe sees the page as it is a second after the scroll stopped; by
        // then nothing is left waiting or half shown either.
        expect(await axeViolationsAsSeen(page), "at the end").toEqual([]);
        await expect(page.locator("[data-motion-state]")).toHaveCount(0);
      });
    }
  });
}

/*
 * The same pages with reduced motion (docs/upgrade-brief.md, merge
 * condition B: axe 0 with motion running and with reduced motion). Nothing
 * moves there and every block is seen at once; the 3D scene gives its place
 * to the still picture of the finished wardrobe.
 */
for (const { name, width, height } of [
  { name: "a computer", width: 1440, height: 900 },
  { name: "a phone", width: 390, height: 844 },
]) {
  test.describe(`axe with reduced motion on ${name}`, () => {
    test.use({ viewport: { width, height }, reducedMotion: "reduce" });

    for (const path of PAGES) {
      test(`${path}: no violation as the page opens and at its end`, async ({
        page,
      }) => {
        await page.goto(path);
        await page.waitForLoadState("load");
        expect(await axeViolationsAsSeen(page), "as the page opens").toEqual(
          [],
        );
        await page.evaluate(() =>
          window.scrollTo({
            top: document.body.scrollHeight,
            behavior: "instant",
          }),
        );
        await page.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(resolve)),
            ),
        );
        expect(await axeViolationsAsSeen(page), "at the end").toEqual([]);
      });
    }
  });
}

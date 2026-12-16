import { expect, type Page, test } from "@playwright/test";
import { axeViolations } from "./support/page-checks";

/*
 * The rhythm of the pages, docs/design-audit.md, E1: 96 px between the
 * sections of a computer, no strip of the page between two bands, the h1 of
 * the inner pages at one height, the text of a form card clear of its
 * frame, and the menu that marks the current page. The slugs are the ones
 * of the seed.
 */

const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

const INNER_PAGES = [
  "/leistungen",
  "/leistungen/kuechen",
  "/leistungen/tueren",
  "/referenzen",
  "/referenzen/wohnkueche-in-eiche",
  "/ueber-uns",
  "/karriere",
  "/karriere/schreiner",
  "/anfrage",
  "/kontakt",
  "/en/services/kitchens",
  "/en/careers",
] as const;

/** Opens a page without motion, so every box is where it stays. */
async function openAtRest(page: Page, path: string) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
}

/** The space above each section of the page, from the one before it. */
const sectionSpaces = (page: Page) =>
  page.locator("main > section").evaluateAll((sections) =>
    sections.slice(1).map((section, index) => {
      const style = getComputedStyle(section);
      const isBand = (element: Element) => element.hasAttribute("data-band");
      return {
        name: section.getAttribute("aria-labelledby"),
        space: Number.parseFloat(
          isBand(section) ? style.marginTop : style.paddingTop,
        ),
        afterBand: isBand(section) && isBand(sections[index]),
      };
    }),
  );

test.describe("the rhythm at 1440 px", () => {
  test.use({ viewport: DESKTOP });

  for (const path of INNER_PAGES) {
    test(`${path} has its h1 at the height of the others`, async ({ page }) => {
      await openAtRest(page, path);
      const top = await page
        .locator("h1")
        .evaluate((heading) => heading.getBoundingClientRect().top);

      // The header of 77 px and 56 px of space.
      expect(Math.abs(top - 133)).toBeLessThan(1);
    });
  }

  for (const path of ["/", "/leistungen/kuechen", "/karriere"] as const) {
    test(`${path} keeps 96 px above each section`, async ({ page }) => {
      await openAtRest(page, path);
      const spaces = await sectionSpaces(page);

      expect(spaces.length).toBeGreaterThan(1);
      for (const { name, space, afterBand } of spaces) {
        expect(space, `${name}`).toBe(afterBand ? 0 : 96);
      }
    });
  }

  for (const path of ["/karriere", "/karriere/schreiner"] as const) {
    test(`${path} puts the form's band right after the Moos band`, async ({
      page,
    }) => {
      await openAtRest(page, path);
      const gap = await page
        .locator('section[aria-labelledby="bewerben-titel"]')
        .evaluate((form) => {
          const before = form.previousElementSibling;
          return before
            ? form.getBoundingClientRect().top -
                before.getBoundingClientRect().bottom
            : null;
        });

      expect(gap).toBe(0);
    });
  }

  test("the request band uses both halves of the row", async ({ page }) => {
    await openAtRest(page, "/referenzen");
    const band = page.getByRole("region", {
      name: "Erzählen Sie uns von Ihrem Projekt",
    });
    const title = await band.getByRole("heading").boundingBox();
    const button = await band
      .getByRole("link", { name: "Projekt anfragen" })
      .boundingBox();

    expect(title?.x).toBeLessThan(DESKTOP.width / 2);
    expect(button?.x).toBeGreaterThan(DESKTOP.width / 2);
  });
});

test.describe("forms", () => {
  test("the text of a card keeps 12 px to the frame, chosen or not", async ({
    page,
  }) => {
    for (const viewport of [DESKTOP, PHONE]) {
      await page.setViewportSize(viewport);
      await openAtRest(page, "/karriere");
      const card = page
        .locator("label")
        .filter({ hasText: "Monteur für Möbel und Küchen" });
      const box = () =>
        card.evaluate((label) => {
          const frame = label.getBoundingClientRect();
          const text = label.querySelector("span")?.getBoundingClientRect();
          return {
            height: frame.height,
            above: text ? text.top - frame.top : 0,
            below: text ? frame.bottom - text.bottom : 0,
          };
        });

      const before = await box();
      expect(before.above).toBeGreaterThanOrEqual(12);
      expect(before.below).toBeGreaterThanOrEqual(12);
      await card.click();
      expect(await box()).toEqual(before);
    }
  });

  test("the steps stand in one row on the phone, with the name of the current one", async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    await openAtRest(page, "/anfrage");
    const steps = page.getByRole("list", { name: "Schritte der Anfrage" });

    // A screen reader still finds three items, the first one current.
    await expect(steps.getByRole("listitem")).toHaveCount(3);
    await expect(steps.locator('[aria-current="step"]')).toContainText(
      "Was planen Sie?",
    );
    const bars = await steps
      .locator("li > span:first-child")
      .evaluateAll((spans) =>
        spans.map((span) => {
          const { top, width } = span.getBoundingClientRect();
          return { top: Math.round(top), width: Math.round(width) };
        }),
      );
    expect(new Set(bars.map(({ top }) => top)).size).toBe(1);
    expect(new Set(bars.map(({ width }) => width)).size).toBe(1);
    expect(bars[0].width).toBeGreaterThan(90);
    expect(await axeViolations(page)).toEqual([]);
  });
});

test.describe("the menu marks the current page", () => {
  for (const [path, name, current] of [
    ["/leistungen", "Leistungen", "page"],
    ["/leistungen/kuechen", "Leistungen", "true"],
    ["/en/services/kitchens", "Services", "true"],
    ["/en/careers", "Careers", "page"],
  ] as const) {
    test(`${path}: ${name}`, async ({ page }) => {
      await page.setViewportSize(DESKTOP);
      await page.goto(path);
      const menu = page.getByRole("navigation", {
        name: path.startsWith("/en") ? "Main menu" : "Hauptmenü",
      });

      const marked = menu.locator("[aria-current]");
      await expect(marked).toHaveCount(1);
      await expect(marked).toHaveText(name);
      await expect(marked).toHaveAttribute("aria-current", current);
      await expect(marked).toHaveCSS("text-decoration-line", "underline");
      await expect(marked).toHaveCSS("text-decoration-thickness", "2px");
    });
  }

  test("follows a click to another page, and marks nothing on the home page", async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");
    const menu = page.getByRole("navigation", { name: "Hauptmenü" });
    await expect(menu.locator("[aria-current]")).toHaveCount(0);

    await menu.getByRole("link", { name: "Kontakt" }).click();
    await expect(page).toHaveURL(/\/kontakt$/);
    await expect(menu.locator("[aria-current]")).toHaveText("Kontakt");
  });
});

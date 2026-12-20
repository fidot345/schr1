import { axeViolations } from "./support/page-checks";
import { expect, type Locator, type Page, test } from "./support/test";

/*
 * The rhythm of the pages: the air of the look between the sections (one
 * fluid space, 96 px on a phone to 200 px on a large monitor; 96 px flat
 * before session 75), no strip of the page between two bands, the h1 of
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

/**
 * The sections of the page: in <main>, inside the element that changes
 * with the page (PageChange, decision 15, session 79).
 */
const PAGE_SECTIONS = "main > section, main [data-page-change] > section";

/**
 * Opens a page without motion, so every box is where it stays. On the home
 * page the still picture takes the place of the 3D panel as the page comes
 * to life: the panel it replaces has no box to measure any more.
 */
async function openAtRest(page: Page, path: string) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(() =>
      page
        .locator(PAGE_SECTIONS)
        .evaluateAll((sections) =>
          sections.every((section) => getComputedStyle(section).display !== ""),
        ),
    )
    .toBe(true);
}

/**
 * The space above each section of the page, from the one before it. Read
 * in one visit to the page: a locator finds the sections in one and reads
 * them in the next, and on the home page React could put the still picture
 * in the place of the 3D panel between the two, so the panel was read when
 * it was out of the page and had no padding (NaN, twice in five runs of
 * the whole suite, session 76).
 */
const sectionSpaces = (page: Page) =>
  page.evaluate(() => {
    const sections = [
      ...document.querySelectorAll(
        "main > section, main [data-page-change] > section",
      ),
    ];
    return sections.slice(1).map((section, index) => {
      const style = getComputedStyle(section);
      const isBand = (element: Element) => element.hasAttribute("data-band");
      return {
        name: section.getAttribute("aria-labelledby"),
        space: Number.parseFloat(
          isBand(section) ? style.marginTop : style.paddingTop,
        ),
        afterBand: isBand(section) && isBand(sections[index]),
      };
    });
  });

test.describe("the rhythm at 1440 px", () => {
  test.use({ viewport: DESKTOP });

  for (const path of INNER_PAGES) {
    test(`${path} starts its first screen at the height of the others`, async ({
      page,
    }) => {
      await openAtRest(page, path);
      // The text of the first screen (PageIntro, session 77): the h1, or
      // the line above it on a project page.
      const top = await page
        .locator("[data-intro-text]")
        .evaluate((text) => text.getBoundingClientRect().top);

      // The header of 77 px and 80 px of space.
      expect(Math.abs(top - 157)).toBeLessThan(1);
    });
  }

  for (const path of ["/", "/leistungen/kuechen", "/karriere"] as const) {
    test(`${path} keeps the same air above each section`, async ({ page }) => {
      await openAtRest(page, path);
      const spaces = await sectionSpaces(page);
      // --spacing-section, as the browser works it out at this width.
      const air = await page.evaluate(() => {
        const probe = document.createElement("div");
        probe.style.paddingTop = "var(--spacing-section)";
        document.body.append(probe);
        const space = Number.parseFloat(getComputedStyle(probe).paddingTop);
        probe.remove();
        return space;
      });

      // 4.34rem + 6.8vw at 1440 px.
      expect(air).toBeCloseTo(167.36, 1);
      expect(spaces.length).toBeGreaterThan(1);
      for (const { name, space, afterBand } of spaces) {
        expect(space, `${name}`).toBeCloseTo(afterBand ? 0 : air, 1);
      }
    });
  }

  test("the air between the sections is 96 px on a phone", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await openAtRest(page, "/karriere");
    const spaces = await sectionSpaces(page);

    expect(spaces.length).toBeGreaterThan(1);
    for (const { name, space, afterBand } of spaces) {
      expect(space, `${name}`).toBe(afterBand ? 0 : 96);
    }
  });

  // Session 77: the trial day is a band under a line, as the form is: two
  // bands meet without a strip of paper between them.
  for (const path of ["/karriere"] as const) {
    test(`${path} puts the form's band right after the trial day's band`, async ({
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

  test("the footer uses the whole row: the pages on the left, the contact and the request in the columns beside them", async ({
    page,
  }) => {
    // Until session 79 the band «Erzählen Sie uns von Ihrem Projekt» at the
    // foot of the pages had the request on the right half; the footer asks
    // for the project since decision 15.
    await openAtRest(page, "/referenzen");
    const footer = page.locator("body > footer");
    const pages = await footer
      .getByRole("navigation", { name: "Seiten" })
      .boundingBox();
    const request = await footer
      .getByRole("link", { name: "Projekt anfragen" })
      .boundingBox();
    const contact = await footer.getByText("85999 Wendelfing").boundingBox();

    // Five columns of twelve for the pages, seven for the rest.
    const pagesEnd = (pages?.x ?? 0) + (pages?.width ?? 0);
    expect(pages?.x).toBeLessThan(DESKTOP.width / 4);
    expect(contact?.x).toBeGreaterThan(pagesEnd);
    expect(request?.x).toBeGreaterThan(pagesEnd);
    expect(contact?.x).toBeGreaterThan(DESKTOP.width * 0.4);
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

/*
 * The menu opens over the whole window from "Menü" at every width since
 * decision 15 (session 79); until then the header of a computer had the
 * row of links that these tests read.
 */
const openMenu = async (page: Page, english = false) => {
  await page
    .getByRole("banner")
    .getByRole("button", { name: english ? "Menu" : "Menü", exact: true })
    .click();
  const menu = page.getByRole("dialog");
  await expect(menu).toBeVisible();
  return menu.getByRole("navigation", {
    name: english ? "Main menu" : "Hauptmenü",
  });
};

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
      const menu = await openMenu(page, path.startsWith("/en"));

      const marked = menu.locator("[aria-current]");
      await expect(marked).toHaveCount(1);
      await expect(marked).toHaveText(name);
      await expect(marked).toHaveAttribute("aria-current", current);

      // The line under a menu item, 1 px in the colour of the text: drawn
      // out under the current page, and at no width under the others.
      const lineOf = (link: Locator) =>
        link.locator(".link-line").evaluate((label) => {
          const line = getComputedStyle(label, "::after");
          return {
            height: line.height,
            drawn: new DOMMatrixReadOnly(line.transform).a,
            sameColour: line.backgroundColor === getComputedStyle(label).color,
          };
        });
      expect(await lineOf(marked)).toEqual({
        height: "1px",
        drawn: 1,
        sameColour: true,
      });
      const others = menu.locator("a:not([aria-current])");
      await expect(others).toHaveCount(4);
      for (const other of await others.all()) {
        expect((await lineOf(other)).drawn).toBe(0);
      }
      await expect(marked).toHaveCSS("text-decoration-line", "none");
    });
  }

  test("follows a click to another page, and marks nothing on the home page", async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");
    const menu = await openMenu(page);
    await expect(menu.locator("[aria-current]")).toHaveCount(0);

    await menu.getByRole("link", { name: "Kontakt" }).click();
    await expect(page).toHaveURL(/\/kontakt$/);
    const again = await openMenu(page);
    await expect(again.locator("[aria-current]")).toHaveText("Kontakt");
  });
});

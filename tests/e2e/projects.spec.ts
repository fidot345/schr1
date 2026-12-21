import de from "../../messages/de.json" with { type: "json" };
import en from "../../messages/en.json" with { type: "json" };
import { followMenuLink } from "./support/menu";
import {
  axeViolations,
  openAndScroll,
  watchConsole,
} from "./support/page-checks";
import {
  expectNoPhotoTwice,
  expectPhotos,
  photoNumbers,
} from "./support/photos";
import { expect, type Page, test } from "./support/test";

/*
 * The projects list and a project page in both languages: no console
 * messages, no axe violations, one h1, no sideways scrolling from 360 to
 * 1920 px, canonical and language alternates, the filter by service with
 * and without JavaScript, the language switch keeps the project, and every
 * link to a project from the home page, the service pages and the project
 * pages opens a page. BRIEF.md stage 3. Slugs and counts are the seed's:
 * six projects, one kitchen, three cabinets. Since session D4 every picture
 * is drawn in code (docs/css-visuals-analysis.md, 4): decorative on the
 * cards, an image with its caption at the top of a project, no photos.
 */

const VIEWPORTS = [
  { name: "1440 px", width: 1440, height: 900 },
  { name: "390 px", width: 390, height: 844 },
] as const;

const WIDTHS = [360, 390, 768, 1024, 1280, 1440, 1920] as const;

const PROJECT_PAGES = [
  "/referenzen",
  "/en/projects",
  "/referenzen?leistung=schraenke-und-moebel",
  "/referenzen/wohnkueche-in-eiche",
  "/en/projects/open-plan-kitchen-in-oak",
] as const;

const PROJECT_PATH = /^(\/en)?\/(referenzen|projects)\/[^/]+$/;

/** The paths of all links on the page. */
const linkPaths = (page: Page): Promise<string[]> =>
  page.$$eval("a[href]", (links) =>
    links.map((link) => new URL((link as HTMLAnchorElement).href).pathname),
  );

/** The project cards of the list, named by the page's h1. */
const cards = (page: Page, title: string) =>
  page
    .getByRole("region", { name: title })
    .locator("li > a[href*='/referenzen/'], li > a[href*='/projects/']");

for (const { name, width, height } of VIEWPORTS) {
  test.describe(`projects pages at ${name}`, () => {
    test.use({ viewport: { width, height } });

    for (const path of PROJECT_PAGES) {
      test(`${path} has no console errors or warnings`, async ({ page }) => {
        const problems = watchConsole(page);

        await openAndScroll(page, path);

        expect(problems).toEqual([]);
      });

      test(`${path} has one h1 and no axe violations`, async ({ page }) => {
        await openAndScroll(page, path);

        await expect(page.locator("h1")).toHaveCount(1);
        expect(await axeViolations(page)).toEqual([]);
      });
    }
  });
}

test.describe("projects pages from 360 to 1920 px", () => {
  for (const path of PROJECT_PAGES) {
    test(`${path} does not scroll sideways`, async ({ page }) => {
      await page.goto(path);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        );
        expect(overflow, `${width} px`).toBe(0);
      }
    });
  }
});

test.describe("projects metadata", () => {
  test("the list has its title, canonical and both languages", async ({
    page,
  }) => {
    await page.goto("/referenzen?leistung=kuechen");

    await expect(page).toHaveTitle("Referenzen | Schreinerei Tannrieder");
    // A filtered list points to the whole list.
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/referenzen$/,
    );
    await expect(
      page.locator('link[rel="alternate"][hreflang="en"]'),
    ).toHaveAttribute("href", /\/en\/projects$/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /.+/,
    );
  });

  test("a project names the same project in the other language", async ({
    page,
  }) => {
    await page.goto("/en/projects/open-plan-kitchen-in-oak");

    await expect(page).toHaveTitle(
      "Open-plan kitchen in oak | Schreinerei Tannrieder",
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/en\/projects\/open-plan-kitchen-in-oak$/,
    );
    await expect(
      page.locator('link[rel="alternate"][hreflang="de"]'),
    ).toHaveAttribute("href", /\/referenzen\/wohnkueche-in-eiche$/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /.+/,
    );
  });
});

for (const javaScriptEnabled of [false, true]) {
  test.describe(`the filter ${javaScriptEnabled ? "with" : "without"} JavaScript`, () => {
    test.use({ javaScriptEnabled, viewport: { width: 1440, height: 900 } });

    test("shows the projects of one service and all again", async ({
      page,
    }) => {
      await page.goto("/referenzen");
      const filter = page.getByRole("navigation", {
        name: "Referenzen nach Leistung filtern",
      });
      await expect(filter.getByRole("link", { name: "Alle" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      await expect(cards(page, "Referenzen")).toHaveCount(6);

      await filter.getByRole("link", { name: "Schränke & Möbel" }).click();
      await expect(page).toHaveURL(
        /\/referenzen\?leistung=schraenke-und-moebel$/,
      );
      await expect(
        filter.getByRole("link", { name: "Schränke & Möbel" }),
      ).toHaveAttribute("aria-current", "page");
      await expect(filter.locator('[aria-current="page"]')).toHaveCount(1);
      await expect(cards(page, "Referenzen")).toHaveCount(3);

      await filter.getByRole("link", { name: "Küchen" }).click();
      await expect(page).toHaveURL(/\/referenzen\?leistung=kuechen$/);
      await expect(cards(page, "Referenzen")).toHaveCount(1);
      await expect(cards(page, "Referenzen")).toHaveAttribute(
        "href",
        "/referenzen/wohnkueche-in-eiche",
      );

      await filter.getByRole("link", { name: "Alle" }).click();
      await expect(page).toHaveURL(/\/referenzen$/);
      await expect(cards(page, "Referenzen")).toHaveCount(6);
    });

    test("uses the English parameter and slugs on /en", async ({ page }) => {
      await page.goto("/en/projects");
      const filter = page.getByRole("navigation", {
        name: "Filter projects by service",
      });

      await filter.getByRole("link", { name: "Kitchens" }).click();
      await expect(page).toHaveURL(/\/en\/projects\?service=kitchens$/);
      await expect(cards(page, "Projects")).toHaveCount(1);
      await expect(cards(page, "Projects")).toHaveAttribute(
        "href",
        "/en/projects/open-plan-kitchen-in-oak",
      );
    });
  });
}

test("an unknown service in the filter shows all projects", async ({
  page,
}) => {
  await page.goto("/referenzen?leistung=gibt-es-nicht");

  await expect(cards(page, "Referenzen")).toHaveCount(6);
  await expect(
    page
      .getByRole("navigation", { name: "Referenzen nach Leistung filtern" })
      .getByRole("link", { name: "Alle" }),
  ).toHaveAttribute("aria-current", "page");
});

test.describe("photographs", () => {
  /*
   * Session 77: the photos of docs/photos.md in place of the drawings in
   * code — the projects 8-13 on their cards, and a project page as a short
   * story: its own photo at the top, two crops of it and one detail photo
   * in the strip (14 for the doors of the Altbau, 15 for the rest), the
   * photos of its neighbours. None twice on a page.
   */
  for (const [path, messages] of [
    ["/referenzen", de],
    ["/en/projects", en],
  ] as const) {
    test(`${path} shows each project's own photo, none twice`, async ({
      page,
    }) => {
      await page.goto(path);
      const main = page.locator("main");
      const numbers = await photoNumbers(main);

      expect([...numbers].sort((a, b) => a - b)).toEqual([
        8, 9, 10, 11, 12, 13,
      ]);
      await expectPhotos(main, numbers, messages.Photos);
      // The first card's photo is the page's largest picture (rule 5).
      await expect(
        main.locator(`[data-photo="${numbers[0]}"] img`),
      ).toHaveAttribute("fetchpriority", "high");
      await expect(
        main.locator(`[data-photo="${numbers[1]}"] img`),
      ).toHaveAttribute("loading", "lazy");
    });
  }

  for (const [slug, own, detail] of [
    ["wohnkueche-in-eiche", 8, 15],
    ["einbauschrank-unter-der-dachschraege", 9, 15],
    ["garderobe-mit-sitzbank", 10, 15],
    ["innentueren-fuer-einen-altbau", 11, 14],
    ["buecherwand-im-wohnzimmer", 12, 15],
    ["badmoebel-aus-massivholz", 13, 15],
  ] as const) {
    test(`/referenzen/${slug} tells its story with its own photo, two crops and a detail`, async ({
      page,
    }) => {
      await page.goto(`/referenzen/${slug}`);
      const main = page.locator("main");
      const top = page.locator('section[aria-labelledby="referenz-titel"]');

      expect(await photoNumbers(top)).toEqual([own]);
      await expect(
        main.locator(`[data-photo="${own}"][data-crop]`),
      ).toHaveCount(2);
      const numbers = await photoNumbers(main);
      expect(numbers.slice(0, 2)).toEqual([own, detail]);
      await expectPhotos(main, numbers, de.Photos);
      // Its crops stand in the strip of details, the one exception.
      await expect(
        main.locator(`[data-detail-strip] [data-photo="${own}"][data-crop]`),
      ).toHaveCount(2);
      await expectNoPhotoTwice(main, own);
      // The neighbours are cards with their own photos.
      const more = page.locator('section[aria-labelledby="weitere-titel"]');
      expect(await photoNumbers(more)).toHaveLength(2);
    });
  }

  test("a service page shows its projects' photos on their cards", async ({
    page,
  }) => {
    await page.goto("/leistungen/schraenke-und-moebel");
    const projects = page.locator(
      'section[aria-labelledby="referenzen-titel"]',
    );

    expect(await photoNumbers(projects)).toHaveLength(3);
    await expectNoPhotoTwice(page.locator("main"));
  });
});

test.describe("language switch on a project page at 1440 px", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("goes to the same project with the other slug", async ({ page }) => {
    await page.goto("/referenzen/wohnkueche-in-eiche");
    await followMenuLink(page, "EN – English");
    await expect(page).toHaveURL(/\/en\/projects\/open-plan-kitchen-in-oak$/);

    await followMenuLink(page, "DE – Deutsch");
    await expect(page).toHaveURL(/\/referenzen\/wohnkueche-in-eiche$/);
  });
});

test.describe("a project page", () => {
  test("has the facts, the link to its service and the projects beside it", async ({
    page,
  }) => {
    await page.goto("/referenzen/wohnkueche-in-eiche");

    // The facts after the story, over dimension lines (session 77).
    for (const label of ["Objekt", "Jahr", "Dauer", "Material"]) {
      await expect(
        page.getByRole("term").filter({ hasText: label }),
      ).toHaveCount(1);
    }
    // The way to the service at the top, under the title.
    await expect(
      page
        .locator('section[aria-labelledby="referenz-titel"]')
        .getByRole("link", { name: "Küchen" }),
    ).toHaveAttribute("href", "/leistungen/kuechen");
    const story = page.getByRole("region", {
      name: "Die Aufgabe Unsere Lösung",
    });
    await expect(
      story.getByRole("heading", { level: 2, name: "Die Aufgabe" }),
    ).toBeVisible();
    await expect(
      story.getByRole("heading", { level: 2, name: "Unsere Lösung" }),
    ).toBeVisible();
    // The projects are a circle: before the first one comes the last.
    const more = page.getByRole("region", { name: "Weitere Referenzen" });
    await expect(more.getByRole("listitem").getByRole("link")).toHaveCount(2);
    await expect(
      more.getByRole("listitem").getByRole("link").first(),
    ).toContainText("Badmöbel aus Massivholz");
    // And the way to all projects in its head (decision 15: the band at the
    // foot of the page went).
    await expect(
      more.getByRole("link", { name: "Alle Referenzen ansehen" }),
    ).toHaveAttribute("href", "/referenzen");
  });
});

test.describe("the way back from a project (decision 16)", () => {
  for (const { path, name, href, width, height } of [
    {
      path: "/referenzen/wohnkueche-in-eiche",
      name: "Referenzen",
      href: "/referenzen",
      width: 1440,
      height: 900,
    },
    {
      path: "/referenzen/wohnkueche-in-eiche",
      name: "Referenzen",
      href: "/referenzen",
      width: 390,
      height: 844,
    },
    {
      path: "/en/projects/bathroom-furniture-in-solid-wood",
      name: "Projects",
      href: "/en/projects",
      width: 1265,
      height: 667,
    },
  ]) {
    test(`${path} at ${width} px: a small link to the list above the title`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto(path);
      const link = page
        .locator("main section")
        .first()
        .getByRole("link", { name, exact: true });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", href);
      // The thin arrow before the word points back.
      const arrow = await link.evaluate((element) => {
        const icon = element.querySelector("svg");
        const word = element.querySelector("span");
        if (!icon || !word) return null;
        return {
          before: icon.getBoundingClientRect().right,
          word: word.getBoundingClientRect().left,
          turned: getComputedStyle(icon).rotate,
        };
      });
      expect(arrow?.before).toBeLessThan(arrow?.word ?? 0);
      expect(arrow?.turned).toBe("180deg");
      // The word and the line of facts beside it stand on one line: the
      // same type, so the same top.
      const tops = await link.evaluate((element) => {
        const facts = element.parentElement?.nextElementSibling;
        const word = element.querySelector("span");
        if (!facts || !word) return null;
        const topOf = (node: Node) => {
          const range = document.createRange();
          range.selectNodeContents(node);
          return range.getBoundingClientRect().top;
        };
        return { word: topOf(word), facts: topOf(facts) };
      });
      expect(tops).not.toBeNull();
      expect(Math.abs((tops?.word ?? 0) - (tops?.facts ?? 9))).toBeLessThan(
        0.6,
      );
      // Above the title, small, and still a target of 44 px.
      const box = await link.boundingBox();
      const title = await page.locator("h1").boundingBox();
      expect((box?.y ?? 0) + (box?.height ?? 0) / 2).toBeLessThan(
        title?.y ?? 0,
      );
      // Rounded: the block is still rising in, on a fraction of a pixel.
      expect(Math.round(box?.height ?? 0)).toBeGreaterThanOrEqual(44);
      expect(
        await link.evaluate((element) =>
          Number.parseFloat(getComputedStyle(element).fontSize),
        ),
      ).toBeLessThanOrEqual(16);

      await link.click();
      await page.waitForURL(`**${href}`);
      await expect(page.locator("h1")).toHaveAccessibleName(name);
    });
  }
});

/*
 * "Weitere Referenzen" on the first, a middle and the last project (the
 * seed's order: Wohnküche first, Badmöbel last): always a pair, side by
 * side, since the projects are a circle. On a phone each card takes the
 * width.
 */
const NEIGHBOURS = [
  {
    path: "/referenzen/wohnkueche-in-eiche",
    region: "Weitere Referenzen",
    labels: ["Vorherige Referenz", "Nächste Referenz"],
  },
  {
    path: "/referenzen/garderobe-mit-sitzbank",
    region: "Weitere Referenzen",
    labels: ["Vorherige Referenz", "Nächste Referenz"],
  },
  {
    path: "/referenzen/badmoebel-aus-massivholz",
    region: "Weitere Referenzen",
    labels: ["Vorherige Referenz", "Nächste Referenz"],
  },
  {
    path: "/en/projects/bathroom-furniture-in-solid-wood",
    region: "More projects",
    labels: ["Previous project", "Next project"],
  },
] as const;

/** The boxes of the list and of its cards, in the order of the page. */
const neighbourBoxes = (page: Page, region: string) =>
  page
    .getByRole("region", { name: region })
    .locator("ul")
    .evaluate((list) => {
      const box = (element: Element) => {
        const { left, right, top, width } = element.getBoundingClientRect();
        return { left, right, top, width };
      };
      return { list: box(list), cards: [...list.children].map(box) };
    });

test.describe("more projects on a project page", () => {
  for (const { path, region, labels } of NEIGHBOURS) {
    test(`${path} shows a pair at 1440 px`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(path);
      const more = page.getByRole("region", { name: region });
      // The cards; the way to all projects stands in the head (decision 15).
      const links = more.getByRole("listitem").getByRole("link");
      await expect(links).toHaveCount(labels.length);
      for (const [index, label] of labels.entries()) {
        await expect(links.nth(index)).toContainText(label);
      }

      const { list, cards } = await neighbourBoxes(page, region);
      // A card is half the row less half the gap of 32 px.
      for (const card of cards) {
        expect(Math.abs(card.width - (list.width - 32) / 2)).toBeLessThan(2);
      }
      expect(cards[0].top).toBe(cards[1].top);
      expect(Math.abs(cards[0].left - list.left)).toBeLessThan(1);
      expect(Math.abs(cards[1].right - list.right)).toBeLessThan(1);
    });
  }

  test("each neighbour takes the width on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/referenzen/wohnkueche-in-eiche");
    const { list, cards } = await neighbourBoxes(page, "Weitere Referenzen");

    expect(cards).toHaveLength(2);
    for (const card of cards) {
      expect(Math.abs(card.width - list.width)).toBeLessThan(1);
    }
  });
});

test.describe("links to the projects", () => {
  for (const path of [
    "/",
    "/en",
    "/leistungen/schraenke-und-moebel",
    "/en/services/cabinets-and-furniture",
    "/referenzen",
    "/en/projects",
    "/referenzen/garderobe-mit-sitzbank",
    "/en/projects/hallway-unit-with-bench",
  ] as const) {
    test(`every project link on ${path} opens a page`, async ({
      page,
      request,
    }) => {
      await page.goto(path);
      const targets = [
        ...new Set(
          (await linkPaths(page)).filter((link) => PROJECT_PATH.test(link)),
        ),
      ];
      expect(targets.length).toBeGreaterThanOrEqual(2);

      for (const target of targets) {
        const response = await request.get(target);
        expect(response.status(), target).toBe(200);
      }
    });
  }

  test("an unknown project is a 404", async ({ request }) => {
    expect((await request.get("/referenzen/gibt-es-nicht")).status()).toBe(404);
    expect((await request.get("/en/projects/does-not-exist")).status()).toBe(
      404,
    );
  });
});

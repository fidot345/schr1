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
 * About us, the careers list and a job page in both languages: no console
 * messages, no axe violations, one h1, no sideways scrolling from 360 to
 * 1920 px, canonical and language alternates, the content from Payload, the
 * JobPosting markup, the language switch keeps the job, and every link to
 * these pages from the home page opens a page. BRIEF.md stage 3. Slugs and
 * counts are the seed's: ten people in the team, three open jobs.
 */

const VIEWPORTS = [
  { name: "1440 px", width: 1440, height: 900 },
  { name: "390 px", width: 390, height: 844 },
] as const;

const WIDTHS = [360, 390, 768, 1024, 1280, 1440, 1920] as const;

const PAGES = [
  "/ueber-uns",
  "/en/about",
  "/karriere",
  "/en/careers",
  "/karriere/schreiner",
  "/karriere/ausbildung-schreiner",
  "/en/careers/joiner",
] as const;

const PAGE_PATH = /^(\/en)?\/(karriere|careers|ueber-uns|about)(\/[^/]+)?$/;

const ACTION_BAR = "Schnellkontakt";

/**
 * The top of the page (the section named by its h1) has its photograph
 * (docs/photos.md, by block; session 77), saying what it shows.
 */
const expectTopPhoto = (
  page: Page,
  titleId: string,
  number: number,
  alts: Record<string, string>,
) =>
  expectPhotos(
    page.locator(`section[aria-labelledby="${titleId}"]`),
    [number],
    alts,
  );

/** The paths of all links on the page. */
const linkPaths = (page: Page): Promise<string[]> =>
  page.$$eval("a[href]", (links) =>
    links.map((link) => new URL((link as HTMLAnchorElement).href).pathname),
  );

/** The types of the JSON-LD blocks of the open page, in their order. */
const markupTypes = (page: Page): Promise<string[]> =>
  page.$$eval('script[type="application/ld+json"]', (scripts) =>
    scripts.map((script) => JSON.parse(script.textContent ?? "{}")["@type"]),
  );

/** The JobPosting markup of the open page; next to it is only the BreadcrumbList. */
const jobPosting = async (page: Page) => {
  expect((await markupTypes(page)).sort()).toEqual([
    "BreadcrumbList",
    "JobPosting",
  ]);
  const scripts = page.locator('script[type="application/ld+json"]');
  for (const text of await scripts.allTextContents()) {
    const data = JSON.parse(text);
    if (data["@type"] === "JobPosting") return data;
  }
  return null;
};

for (const { name, width, height } of VIEWPORTS) {
  test.describe(`about and careers pages at ${name}`, () => {
    test.use({ viewport: { width, height } });

    for (const path of PAGES) {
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

test.describe("about and careers pages from 360 to 1920 px", () => {
  for (const path of PAGES) {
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

test.describe("metadata", () => {
  test("/ueber-uns has its title, canonical and both languages", async ({
    page,
  }) => {
    await page.goto("/ueber-uns");

    await expect(page).toHaveTitle("Über uns | Schreinerei Tannrieder");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/ueber-uns$/,
    );
    await expect(
      page.locator('link[rel="alternate"][hreflang="en"]'),
    ).toHaveAttribute("href", /\/en\/about$/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /Georg Tannrieder/,
    );
  });

  test("/en/careers has its title, canonical and both languages", async ({
    page,
  }) => {
    await page.goto("/en/careers");

    await expect(page).toHaveTitle("Careers | Schreinerei Tannrieder");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/en\/careers$/,
    );
    await expect(
      page.locator('link[rel="alternate"][hreflang="de"]'),
    ).toHaveAttribute("href", /\/karriere$/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /.+/,
    );
  });

  test("a job names the same job in the other language", async ({ page }) => {
    await page.goto("/en/careers/joiner");

    await expect(page).toHaveTitle("Joiner (m/f/d) | Schreinerei Tannrieder");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/en\/careers\/joiner$/,
    );
    await expect(
      page.locator('link[rel="alternate"][hreflang="de"]'),
    ).toHaveAttribute("href", /\/karriere\/schreiner$/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /apprenticeship as a joiner/,
    );
  });
});

test.describe("the about page", () => {
  test("has the story with the workbench photo, the mark, the workshop band and the team without photos", async ({
    page,
  }) => {
    await page.goto("/ueber-uns");

    await expect(page.locator("h1")).toHaveText("Familienbetrieb seit 1989");
    await expect(
      page.getByText("Georg Tannrieder hat die Werkstatt"),
    ).toBeVisible();
    await expect(
      page.getByText("Meisterbetrieb", { exact: true }),
    ).toBeVisible();

    const team = page.getByRole("region", { name: "Das Team" });
    await expect(team.locator("dt")).toHaveCount(10);
    await expect(team.locator("dt").first()).toHaveText("Johannes Tannrieder");
    await expect(
      team.getByText("Schreinermeister, Inhaber", { exact: true }),
    ).toBeVisible();
    await expect(team.getByText("seit 2003", { exact: true })).toBeVisible();
    await expect(team.locator("img")).toHaveCount(0);

    // The workbench at the window at the top (2), the workshop as the dark
    // band (19), oak close and hands oiling oak in the pair of details (15,
    // 16). No crop: until session 78 the pair repeated photo 2 as a crop.
    await expectPhotos(page.locator("main"), [2, 19, 15, 16], de.Photos);
    await expectNoPhotoTwice(page.locator("main"));
    await expect(page.locator("main [data-crop]")).toHaveCount(0);
  });

  test("is in English on /en/about", async ({ page }) => {
    await page.goto("/en/about");

    await expect(page.locator("h1")).toHaveText("Family business since 1989");
    await expectTopPhoto(page, "ueber-uns-titel", 2, en.Photos);
    const team = page.getByRole("region", { name: "The team" });
    await expect(team.locator("dt")).toHaveCount(10);
    await expect(
      team.getByText("Master joiner, owner", { exact: true }),
    ).toBeVisible();
    await expect(team.getByText("since 2003", { exact: true })).toBeVisible();
  });

  test("leads on to the open positions", async ({ page }) => {
    await page.goto("/ueber-uns");

    await page
      // The head of the team since decision 15 (the band at the foot of
      // the page went).
      .getByRole("region", { name: "Das Team" })
      .getByRole("link", { name: "Offene Stellen ansehen" })
      .click();
    await expect(page).toHaveURL(/\/karriere$/);
  });
});

test.describe("the careers page", () => {
  test("lists the open jobs with type, start and pay", async ({ page }) => {
    await page.goto("/karriere");

    await expect(page.locator("h1")).toHaveText("Karriere");
    const jobs = page.getByRole("region", { name: "Offene Stellen" });
    await expect(jobs.getByRole("link")).toHaveCount(3);
    await expect(
      jobs.getByRole("link", { name: /Schreiner \(m\/w\/d\)/ }).first(),
    ).toHaveAttribute("href", "/karriere/schreiner");
    await expect(
      jobs.getByText("Vollzeit, ab sofort, 19–23 € pro Stunde"),
    ).toBeVisible();
    await expect(
      jobs.getByText(
        "Ausbildung, September 2027, 1. Jahr 900 €, 2. Jahr 1.000 €, 3. Jahr 1.100 € im Monat",
      ),
    ).toBeVisible();
  });

  test("has its photos and why it is good to work here", async ({ page }) => {
    await page.goto("/karriere");

    // A joiner planing at the top (17), the wall of tools in the band (18).
    await expectPhotos(page.locator("main"), [17, 18], de.Photos);
    const benefits = page.getByRole("region", { name: "Was wir bieten" });
    await expect(benefits.getByRole("listitem")).toHaveCount(4);
    await expect(
      benefits.getByText("Feste Arbeitszeiten, freitags ist um 12 Uhr Schluss"),
    ).toBeVisible();

    await page.goto("/en/careers");
    await expectTopPhoto(page, "karriere-titel", 17, en.Photos);
    await expect(
      page.getByRole("region", { name: "What we offer" }).getByRole("listitem"),
    ).toHaveCount(4);
  });

  test("has the trial day and right after it the application form", async ({
    page,
  }) => {
    await page.goto("/karriere");

    const trial = page.getByRole("region", {
      name: "Schnuppertag für Schüler:innen",
    });
    await expect(
      trial.getByRole("link", { name: "Schnuppertag anfragen" }),
    ).toHaveAttribute("href", "/karriere?stelle=schnuppertag#bewerben");
    await expect(page.locator("main form")).toHaveCount(1);

    // The order of BRIEF.md section 2; the questions, when there are any
    // in Payload, come after the form.
    const headings = await page
      .getByRole("main")
      .getByRole("heading", { level: 2 })
      .allTextContents();
    const form = headings.indexOf("In 60 Sekunden bewerben – ohne Lebenslauf");
    expect(form).toBeGreaterThan(0);
    expect(headings[form - 1]).toBe("Schnuppertag für Schüler:innen");
  });

  test("is in English on /en/careers", async ({ page }) => {
    await page.goto("/en/careers");

    const jobs = page.getByRole("region", { name: "Open positions" });
    await expect(jobs.getByRole("link")).toHaveCount(3);
    await expect(
      jobs.getByRole("link", { name: /Joiner \(m\/f\/d\)/ }).first(),
    ).toHaveAttribute("href", "/en/careers/joiner");
    await expect(
      jobs.getByText("Full-time, immediately, €19–23 per hour"),
    ).toBeVisible();
    await expect(
      jobs.getByText(
        "Apprenticeship, September 2027, 1st year €900, 2nd year €1,000, 3rd year €1,100 per month",
      ),
    ).toBeVisible();
  });
});

test.describe("a job page", () => {
  test("has the facts, the lists and the way to apply", async ({ page }) => {
    await page.goto("/karriere/schreiner");

    await expect(page.locator("h1")).toHaveText("Schreiner (m/w/d)");
    // Hands marking a board at the top (photo 3, by block), the only photo.
    await expectTopPhoto(page, "stelle-titel", 3, de.Photos);
    expect(await photoNumbers(page.locator("main"))).toEqual([3]);
    for (const [label, value] of [
      ["Art der Stelle", "Vollzeit"],
      ["Start", "ab sofort"],
      ["Arbeitszeit", "Mo–Do 7:00–16:30, Fr 7:00–12:00"],
      ["Lohn", "19–23 € pro Stunde"],
    ]) {
      const term = page.getByRole("term").filter({ hasText: label });
      await expect(term).toHaveCount(1);
      await expect(term.locator("xpath=following-sibling::dd")).toHaveText(
        value,
      );
    }

    const details = page.getByRole("region", { name: "Das erwartet dich" });
    for (const heading of [
      "Deine Aufgaben",
      "Was du mitbringst",
      "Was wir bieten",
    ]) {
      await expect(
        details.getByRole("heading", { name: heading }),
      ).toBeVisible();
    }
    await expect(details.getByRole("listitem")).toHaveCount(12);

    const apply = page.getByRole("region", {
      name: "In 60 Sekunden bewerben – ohne Lebenslauf",
    });
    await expect(apply.locator("form")).toHaveCount(1);
    await expect(
      apply.getByRole("radio", { name: "Schreiner (m/w/d)", exact: true }),
    ).toBeChecked();
    await expect(
      apply.getByRole("link", { name: "Alle offenen Stellen ansehen" }),
    ).toHaveAttribute("href", "/karriere");
    await expect(
      apply.getByRole("link", { name: "089 99998 412" }),
    ).toHaveAttribute("href", "tel:+498999998412");
  });

  test("shows the text of an apprenticeship as its pay", async ({ page }) => {
    await page.goto("/karriere/ausbildung-schreiner");

    await expect(
      page
        .getByRole("term")
        .filter({ hasText: "Lohn" })
        .locator("xpath=following-sibling::dd"),
    ).toHaveText("1. Jahr 900 €, 2. Jahr 1.000 €, 3. Jahr 1.100 € im Monat");
    await expect(
      page
        .getByRole("term")
        .filter({ hasText: "Art der Stelle" })
        .locator("xpath=following-sibling::dd"),
    ).toHaveText("Ausbildung");
  });

  test("is in English on /en/careers/joiner", async ({ page }) => {
    await page.goto("/en/careers/joiner");

    await expect(page.locator("h1")).toHaveText("Joiner (m/f/d)");
    await expect(
      page
        .getByRole("term")
        .filter({ hasText: "Pay" })
        .locator("xpath=following-sibling::dd"),
    ).toHaveText("€19–23 per hour");
    await expect(
      page.getByRole("region", { name: "What to expect" }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("region", { name: "Apply in 60 seconds – no CV needed" })
        .getByRole("radio", { name: "Joiner (m/f/d)", exact: true }),
    ).toBeChecked();
  });

  /*
   * The review of session 81: set as running text, the title of a job
   * moved when Big Shoulders came after the first paint — "(m/f/d)" went
   * sideways behind the wider or narrower fallback (0.02 of layout shift
   * at 1265 px, 0.08 at 360). Its words now stand in boxes as wide as the
   * font makes them (SizedWords). The text under the title is Albert Sans
   * and may still reflow by a hair: only the shifts of the title count.
   */
  for (const [path, width, height] of [
    ["/karriere/monteur", 360, 800],
    ["/karriere/schreiner", 1265, 667],
    ["/en/careers/joiner", 1265, 667],
    ["/en/careers/apprenticeship-joiner", 390, 844],
  ] as const) {
    test(`${path} at ${width} px: the title does not move when the fonts come late`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.route(/\.woff2(\?|$)/, async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        await route.continue();
      });
      await page.addInitScript(() => {
        const moved: string[] = [];
        Object.assign(window, { titleShifts: moved });
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            const { sources = [] } = entry as unknown as {
              sources?: { node: Node | null }[];
            };
            for (const { node } of sources) {
              const element =
                node instanceof Element ? node : (node?.parentElement ?? null);
              if (element?.closest("h1")) {
                moved.push(element.textContent?.trim() ?? "");
              }
            }
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      await page.goto(path, { waitUntil: "domcontentloaded" });
      // The display font has come, and a moment after it.
      await expect
        .poll(() =>
          page.evaluate(() =>
            [...document.fonts].some(
              (face) =>
                face.family.includes("Big Shoulders") &&
                face.status === "loaded",
            ),
          ),
        )
        .toBe(true);
      await page.waitForTimeout(500);
      expect(
        await page.evaluate(
          () => (window as unknown as { titleShifts: string[] }).titleShifts,
        ),
      ).toEqual([]);
      // One phrase for a screen reader, the words in boxes for the eye.
      await expect(page.locator("h1 .words-sized")).toHaveCount(1);
    });
  }
});

test.describe("the JobPosting markup", () => {
  test("of a job with a pay range", async ({ page }) => {
    await page.goto("/karriere/schreiner");
    const posting = await jobPosting(page);

    expect(posting).toMatchObject({
      "@context": "https://schema.org",
      "@type": "JobPosting",
      title: "Schreiner (m/w/d)",
      employmentType: "FULL_TIME",
      hiringOrganization: {
        "@type": "Organization",
        name: "Schreinerei Tannrieder",
      },
      jobLocation: {
        address: {
          streetAddress: "Werkstattweg 4",
          addressLocality: "Wendelfing",
          addressCountry: "DE",
        },
      },
      baseSalary: {
        currency: "EUR",
        value: { minValue: 19, maxValue: 23, unitText: "HOUR" },
      },
    });
    expect(posting.datePosted).toMatch(/^2026-11-02/);
    expect(posting.description).toContain(
      "<li>Moderne Maschinen in der Werkstatt</li>",
    );
  });

  test("of an apprenticeship, with no figures for the pay", async ({
    page,
  }) => {
    await page.goto("/karriere/ausbildung-schreiner");
    const posting = await jobPosting(page);

    expect(posting).toMatchObject({
      "@type": "JobPosting",
      employmentType: "OTHER",
    });
    expect(posting).not.toHaveProperty("baseSalary");
  });

  test("in English on the English page", async ({ page }) => {
    await page.goto("/en/careers/joiner");
    const posting = await jobPosting(page);

    expect(posting.title).toBe("Joiner (m/f/d)");
    expect(posting.description).toContain("<strong>Your tasks</strong>");
  });

  test("is only on job pages", async ({ page }) => {
    for (const path of ["/karriere", "/ueber-uns"]) {
      await page.goto(path);
      expect(await markupTypes(page)).toEqual(["BreadcrumbList"]);
    }
  });
});

test.describe("language switch at 1440 px", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("goes to the same job with the other slug", async ({ page }) => {
    await page.goto("/karriere/schreiner");
    await followMenuLink(page, "EN – English");
    await expect(page).toHaveURL(/\/en\/careers\/joiner$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Joiner/);

    await followMenuLink(page, "DE – Deutsch");
    await expect(page).toHaveURL(/\/karriere\/schreiner$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      /Schreiner/,
    );
  });

  test("keeps the apprenticeship and the other two pages", async ({ page }) => {
    await page.goto("/en/careers/apprenticeship-joiner");
    await followMenuLink(page, "DE – Deutsch");
    await expect(page).toHaveURL(/\/karriere\/ausbildung-schreiner$/);

    await page.goto("/karriere");
    await followMenuLink(page, "EN – English");
    await expect(page).toHaveURL(/\/en\/careers$/);

    await page.goto("/ueber-uns");
    await followMenuLink(page, "EN – English");
    await expect(page).toHaveURL(/\/en\/about$/);
  });
});

test.describe("the mobile bar at 390 px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("is on the about page, not on the careers pages", async ({ page }) => {
    await page.goto("/ueber-uns");
    await expect(
      page.getByRole("navigation", { name: ACTION_BAR }),
    ).toHaveCount(1);

    for (const path of [
      "/karriere",
      "/karriere/schreiner",
      "/en/careers/joiner",
    ]) {
      await page.goto(path);
      await expect(
        page.getByRole("navigation", { name: ACTION_BAR }),
      ).toHaveCount(0);
    }
  });
});

test.describe("links to these pages", () => {
  for (const path of ["/", "/en", "/ueber-uns", "/en/careers"] as const) {
    test(`every link to them on ${path} opens a page`, async ({
      page,
      request,
    }) => {
      await page.goto(path);
      const targets = [
        ...new Set(
          (await linkPaths(page)).filter((link) => PAGE_PATH.test(link)),
        ),
      ];
      expect(targets.length).toBeGreaterThanOrEqual(2);

      for (const target of targets) {
        const response = await request.get(target);
        expect(response.status(), target).toBe(200);
      }
    });
  }

  test("the home page reaches all three jobs", async ({ page }) => {
    await page.goto("/");

    const targets = new Set(await linkPaths(page));
    for (const slug of ["schreiner", "monteur", "ausbildung-schreiner"]) {
      expect(targets.has(`/karriere/${slug}`), slug).toBe(true);
    }
  });

  test("an unknown job is a 404", async ({ request }) => {
    expect((await request.get("/karriere/gibt-es-nicht")).status()).toBe(404);
    expect((await request.get("/en/careers/does-not-exist")).status()).toBe(
      404,
    );
    // A job under the other language's slug does not exist either.
    expect((await request.get("/en/careers/schreiner")).status()).toBe(404);
  });
});

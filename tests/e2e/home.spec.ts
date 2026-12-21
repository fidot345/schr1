import de from "../../messages/de.json" with { type: "json" };
import en from "../../messages/en.json" with { type: "json" };
import {
  axeViolations,
  openAndScroll,
  watchConsole,
} from "./support/page-checks";
import { expect, test } from "./support/test";

/*
 * The home page on a desktop and on a phone: no console messages, no axe
 * violations, the phone menu works with the keyboard, and nothing comes from
 * another domain or sets a cookie. And it shows the content of Payload: the
 * texts of the seed (seed/data.ts) in both languages, no placeholder text.
 * Since session 75 its pictures are the photographs of docs/photos.md
 * (decision 7 of docs/upgrade-brief.md), each with its alt text from
 * messages, and the first frame of the 3D scene as its still picture.
 */

/**
 * The photographs of the home page by the section they stand in (its
 * aria-labelledby), in the order of the page: the numbers of
 * src/lib/photos.ts. The projects are those of the seed.
 */
const PHOTOS = {
  "hero-titel": ["01"],
  "leistungen-titel": ["04", "05", "06", "07"],
  "projekte-titel": ["08", "11", "09"],
  "ablauf-titel": ["18"],
  "jobs-titel": ["03"],
  "familie-titel": ["02"],
} as const;

/** A picture of the site: a file of the build, sized by next/image. */
const OWN_PICTURE =
  /^\/_next\/image\?url=%2F_next%2Fstatic%2Fmedia%2F[^&]+&w=\d+&q=\d+$/;

/** Words of the photo stand-ins and of placeholder text that must be gone. */
const PLACEHOLDER = /Platzhalter|Placeholder|Foto:|Photo:|Lorem|ipsum/i;

const VIEWPORTS = [
  { name: "1440 px", width: 1440, height: 900 },
  { name: "390 px", width: 390, height: 844 },
] as const;

const HOME_PAGES = ["/", "/en"] as const;

for (const { name, width, height } of VIEWPORTS) {
  test.describe(`home page at ${name}`, () => {
    test.use({ viewport: { width, height } });

    for (const path of HOME_PAGES) {
      test(`${path} has no console errors or warnings`, async ({ page }) => {
        const problems = watchConsole(page);

        await openAndScroll(page, path);

        expect(problems).toEqual([]);
      });

      test(`${path} has no axe violations`, async ({ page }) => {
        await openAndScroll(page, path);

        expect(await axeViolations(page)).toEqual([]);
      });
    }
  });
}

test.describe("content from Payload", () => {
  for (const { name, width, height } of VIEWPORTS) {
    test(`every picture is a file of the build, none from Payload or another place, at ${name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      for (const path of HOME_PAGES) {
        await openAndScroll(page, path);

        const sources = await page
          .locator("main img")
          .evaluateAll((images) =>
            images.map((image) => image.getAttribute("src") ?? ""),
          );
        expect(sources.length).toBeGreaterThan(10);
        for (const source of sources) {
          expect(source).toMatch(OWN_PICTURE);
        }
        await expect(page.locator('main img[src*="/api/media/"]')).toHaveCount(
          0,
        );
        // No drawing in code is left on the home page.
        await expect(page.locator('main img[src^="/visuals/"]')).toHaveCount(0);
        // And no blurred stand-in travels in the HTML: next/image gets the
        // address and the size of a photo only (review of session 75).
        const html = await (await page.request.get(path)).text();
        expect(html).not.toContain("blurDataURL");
        expect(html).not.toContain("data:image/");
      }
    });
  }

  for (const path of HOME_PAGES) {
    test(`${path} shows the photographs of its blocks, none twice`, async ({
      page,
    }) => {
      await page.goto(path);
      const messages = path === "/" ? de : en;
      const shown: string[] = [];

      for (const [id, numbers] of Object.entries(PHOTOS)) {
        const frames = page.locator(
          `section[aria-labelledby="${id}"] [data-photo]`,
        );
        await expect(frames).toHaveCount(numbers.length);
        for (const [index, number] of numbers.entries()) {
          const frame = frames.nth(index);
          await expect(frame).toHaveAttribute(
            "data-photo",
            String(Number(number)),
          );
          // The alt text of the photo, from messages; the frame holds the
          // place before the file arrives.
          await expect(frame.locator("img")).toHaveAttribute(
            "alt",
            messages.Photos[number],
          );
          await expect(frame.locator("img")).toHaveAttribute(
            "decoding",
            "async",
          );
          shown.push(number);
        }
      }
      expect(new Set(shown).size).toBe(shown.length);
      await expect(page.locator("main [data-photo]")).toHaveCount(shown.length);

      // Only the first screen's photo loads first, the others when the
      // page comes near them.
      await expect(page.locator('main img[fetchpriority="high"]')).toHaveCount(
        1,
      );
      await expect(
        page.locator(
          'section[aria-labelledby="hero-titel"] img[fetchpriority="high"]',
        ),
      ).toHaveCount(1);
      await expect(
        page.locator('main [data-photo] img[loading="lazy"]'),
      ).toHaveCount(shown.length - 1);
    });
  }

  for (const path of HOME_PAGES) {
    test(`${path} has no photo stand-ins and no placeholder text`, async ({
      page,
    }) => {
      await page.goto(path);
      const messages = path === "/" ? de : en;

      await expect(page.locator(".photo-placeholder")).toHaveCount(0);
      // Every image is named by its text from messages: a photo by what
      // it shows, the still picture of the scene by its own line.
      const captions = [
        ...Object.values(messages.Photos),
        messages.HomePage.sceneImageAlt,
      ] as string[];
      const labels = await page
        .locator("main img:not([alt=''])")
        .evaluateAll((images) =>
          images.map((image) => image.getAttribute("alt") ?? ""),
        );
      expect(labels.length).toBeGreaterThan(0);
      for (const label of labels) {
        expect(captions).toContain(label);
        expect(label).not.toMatch(PLACEHOLDER);
      }
      // The text of the page, without its scripts and without <noscript>:
      // with JavaScript on, the still picture of the scene is raw markup
      // there.
      const text = await page.evaluate(() => {
        const body = document.body.cloneNode(true) as HTMLElement;
        for (const element of body.querySelectorAll("script, noscript")) {
          element.remove();
        }
        return body.textContent ?? "";
      });
      expect(text).not.toMatch(PLACEHOLDER);
    });
  }

  test("/ shows the texts of the admin panel", async ({ page }) => {
    await page.goto("/");
    const main = page.locator("main");

    await expect(page.locator("h1")).toHaveText(
      "Möbel nach Maß aus unserer Werkstatt in Wendelfing",
    );
    await expect(
      main.getByText("Meisterbetrieb", { exact: true }),
    ).toBeVisible();

    const services = page.getByRole("region", { name: "Was wir bauen" });
    await expect(services.getByRole("link")).toHaveCount(4);
    await expect(
      services.getByRole("link", { name: /Küchen/ }),
    ).toHaveAttribute("href", "/leistungen/kuechen");

    const scene = page.getByRole("region", { name: "Vom Brett zum Schrank" });
    await expect(scene.getByText("Zuschnitt", { exact: true })).toBeVisible();
    await expect(scene.getByText(/^Jedes Teil wird/)).toBeVisible();

    const projects = page.getByRole("region", { name: "Ausgewählte Projekte" });
    await expect(projects.locator('a[href^="/referenzen/"]')).toHaveCount(3);
    await expect(
      projects.getByText("Einfamilienhaus, 2025, 9 Wochen"),
    ).toBeVisible();

    const jobs = page.getByRole("region", { name: "Wir suchen Verstärkung" });
    await expect(jobs.locator('a[href^="/karriere/"]')).toHaveCount(3);
    await expect(
      jobs.getByText("Vollzeit, ab sofort, 19–23 € pro Stunde"),
    ).toBeVisible();

    const stories = page.getByRole("region", { name: "Was Kunden sagen" });
    await expect(stories.locator("figure")).toHaveCount(3);
    await expect(
      stories.getByText("Familie K., Einfamilienhaus"),
    ).toBeVisible();

    const contact = page.getByRole("region", { name: "Sprechen Sie mit uns" });
    await expect(contact.getByText("7:00–16:30 Uhr")).toBeVisible();
    await expect(
      contact.getByText(/Umkreis von etwa 40 km um Wendelfing/),
    ).toBeVisible();
    await expect(
      page
        .locator("footer")
        .getByText(
          "Schreinerei mit eigener Werkstatt in Wendelfing, seit 1989.",
        ),
    ).toBeVisible();
  });

  test("/en shows the English texts of the admin panel", async ({ page }) => {
    await page.goto("/en");

    await expect(page.locator("h1")).toHaveText(
      "Made-to-measure furniture from our workshop in Wendelfing",
    );
    await expect(
      page
        .getByRole("region", { name: "What we build" })
        .getByRole("link", { name: /Kitchens/ }),
    ).toHaveAttribute("href", "/en/services/kitchens");
    const scene = page.getByRole("region", { name: "From board to wardrobe" });
    await expect(scene.getByText("Cutting", { exact: true })).toBeVisible();
    await expect(scene.getByText(/^Every part is cut/)).toBeVisible();
    await expect(
      page
        .getByRole("region", { name: "Selected projects" })
        .getByText("Detached house, 2025, 9 weeks"),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "We're hiring" }).locator("li"),
    ).toHaveCount(3);
    await expect(
      page.locator("footer").getByText("Joinery with its own workshop"),
    ).toBeVisible();
  });
});

// That no page scrolls sideways on a phone: page-width.spec.ts.

/*
 * The menu of the site (decision 15, session 79; a phone menu until then):
 * at every width the header has the logo, the request button and "Menü",
 * and the menu opens over the whole window on Tannengrün. A native
 * popover: without JavaScript it opens and closes too; with it the focus
 * stays inside and the page behind stands.
 */
for (const { name, width, height } of [
  { name: "390 px", width: 390, height: 844 },
  { name: "1440 px", width: 1440, height: 900 },
]) {
  test.describe(`the menu at ${name}`, () => {
    test.use({ viewport: { width, height } });

    test("the header has the logo, the request button and Menü, and no menu of its own", async ({
      page,
    }) => {
      await page.goto("/leistungen");
      const header = page.getByRole("banner");
      await expect(
        header.getByRole("link", { name: /zur Startseite/ }),
      ).toBeVisible();
      await expect(
        header.getByRole("link", {
          name: width < 640 ? "Anfrage" : "Projekt anfragen",
          exact: true,
        }),
      ).toBeVisible();
      await expect(
        header.getByRole("button", { name: "Menü", exact: true }),
      ).toBeVisible();
      // The pages and the language are in the menu, not in the bar.
      await expect(header.getByRole("navigation")).toHaveCount(0);
    });

    test("opens with the keyboard over the whole window on green; Tab stays inside, Esc closes", async ({
      page,
    }) => {
      await page.goto("/leistungen");
      const menuButton = page
        .getByRole("banner")
        .getByRole("button", { name: "Menü", exact: true });
      const menu = page.getByRole("dialog", { name: "Menü" });
      await expect(menu).toBeHidden();
      const pageWidth = await page.evaluate(
        () => document.documentElement.clientWidth,
      );

      // Enter opens it; focus moves to "Schließen" and stays inside the menu.
      await menuButton.focus();
      await page.keyboard.press("Enter");
      await expect(menu).toBeVisible();
      await expect(menuButton).toHaveAttribute("aria-expanded", "true");
      await expect(
        menu.getByRole("button", { name: "Schließen" }),
      ).toBeFocused();

      // Over the whole window, opaque, on Tannengrün.
      await expect
        .poll(() =>
          menu.evaluate((element) => getComputedStyle(element).opacity),
        )
        .toBe("1");
      // The whole window but for the place of the scrollbar, which stays
      // while the page stands and shows the green of <html>.
      const box = await menu.boundingBox();
      expect({ x: box?.x, y: box?.y, height: box?.height }).toEqual({
        x: 0,
        y: 0,
        height,
      });
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(
        Math.min(pageWidth, width - 20),
      );
      expect(box?.width ?? 0).toBeLessThanOrEqual(width);
      expect(
        await page.evaluate(
          () => getComputedStyle(document.documentElement).backgroundColor,
        ),
      ).toBe("rgb(31, 69, 55)");
      expect(
        await menu.evaluate(
          (element) => getComputedStyle(element).backgroundColor,
        ),
      ).toBe("rgb(31, 69, 55)");

      // The pages in the large type, the current one marked; the language,
      // the request and a line with the phone and the address.
      const nav = menu.getByRole("navigation", { name: "Hauptmenü" });
      for (const item of [
        "Leistungen",
        "Referenzen",
        "Über uns",
        "Karriere",
        "Kontakt",
      ]) {
        await expect(
          nav.getByRole("link", { name: item, exact: true }),
        ).toBeVisible();
      }
      await expect(
        nav.getByRole("link", { name: "Leistungen", exact: true }),
      ).toHaveAttribute("aria-current", "page");
      const size = await nav
        .getByRole("link", { name: "Referenzen", exact: true })
        .evaluate((link) => Number.parseFloat(getComputedStyle(link).fontSize));
      expect(size).toBeGreaterThanOrEqual(40);
      await expect(
        menu.getByRole("navigation", { name: "Sprache im Menü" }),
      ).toBeVisible();
      await expect(
        menu.getByRole("link", { name: "Projekt anfragen" }),
      ).toBeVisible();
      await expect(
        menu.getByRole("link", { name: "089 99998 412" }),
      ).toBeVisible();
      await expect(menu.getByText(/85999 Wendelfing/)).toBeVisible();

      // The page behind stands; Tab and Shift+Tab stay inside.
      expect(
        await page.evaluate(
          () => getComputedStyle(document.documentElement).overflow,
        ),
      ).toBe("hidden");
      for (const key of [
        ...Array<string>(12).fill("Tab"),
        ...Array<string>(4).fill("Shift+Tab"),
      ]) {
        await page.keyboard.press(key);
        expect(
          await menu.evaluate((element) =>
            element.contains(document.activeElement),
          ),
        ).toBe(true);
      }

      // Esc closes it and gives the focus back to "Menü".
      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();
      await expect(menuButton).toBeFocused();
      await expect(menuButton).toHaveAttribute("aria-expanded", "false");
      expect(
        await page.evaluate(() => document.documentElement.style.overflow),
      ).toBe("");
      expect(
        await page.evaluate(
          () => getComputedStyle(document.documentElement).backgroundColor,
        ),
      ).not.toBe("rgb(31, 69, 55)");

      // Space opens it again, Enter on "Schließen" closes it.
      await page.keyboard.press("Space");
      await expect(menu).toBeVisible();
      await menu.getByRole("button", { name: "Schließen" }).focus();
      await page.keyboard.press("Enter");
      await expect(menu).toBeHidden();
      await expect(menuButton).toBeFocused();
    });

    test("a link of the menu leads to its page and closes the menu", async ({
      page,
    }) => {
      await page.goto("/");
      await page
        .getByRole("banner")
        .getByRole("button", { name: "Menü", exact: true })
        .click();
      const menu = page.getByRole("dialog", { name: "Menü" });
      await menu
        .getByRole("navigation", { name: "Hauptmenü" })
        .getByRole("link", { name: "Referenzen", exact: true })
        .click();
      await page.waitForURL("**/referenzen");
      await expect(menu).toBeHidden();
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.style.overflow),
      ).toBe("");
    });
  });
}

test.describe("the menu and the history", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the back button closes it, also between two projects", async ({
    page,
  }) => {
    // Review of session 79: the route stays /referenzen/[slug], the
    // address changes; the menu closed only on a new route.
    await page.goto("/referenzen/wohnkueche-in-eiche");
    await page
      .getByRole("region", { name: "Weitere Referenzen" })
      .getByRole("listitem")
      .getByRole("link")
      .last()
      .click();
    await page.waitForURL(
      (url) => !url.pathname.endsWith("wohnkueche-in-eiche"),
    );
    await page
      .getByRole("banner")
      .getByRole("button", { name: "Menü", exact: true })
      .click();
    const menu = page.getByRole("dialog", { name: "Menü" });
    await expect(menu).toBeVisible();

    await page.goBack();
    await page.waitForURL("**/referenzen/wohnkueche-in-eiche");
    await expect(menu).toBeHidden();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.style.overflow))
      .toBe("");
  });

  test("a menu opened before the script came stays open", async ({ page }) => {
    // The page's scripts come late, as on a slow phone: "Menü" works
    // before them (a popover), and they must not close it.
    await page.route("**/_next/static/chunks/*.js", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue();
    });
    await page.goto("/impressum", { waitUntil: "commit" });
    const button = page
      .getByRole("banner")
      .getByRole("button", { name: "Menü", exact: true });
    await button.click();
    const menu = page.getByRole("dialog", { name: "Menü" });
    await expect(menu).toBeVisible();
    // The script has come: "Menü" says aria-expanded.
    await expect(button).toHaveAttribute("aria-expanded", "true", {
      timeout: 15_000,
    });
    await expect(menu).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.style.overflow),
    ).toBe("hidden");
  });
});

test.describe("the menu without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("opens from Menü, closes with Esc and Schließen, and its links lead to their pages", async ({
    page,
  }) => {
    await page.goto("/");
    const menuButton = page
      .getByRole("banner")
      .getByRole("button", { name: "Menü", exact: true });
    const menu = page.getByRole("dialog", { name: "Menü" });
    await expect(menu).toBeHidden();
    await menuButton.click();
    await expect(menu).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();

    await menuButton.click();
    await menu.getByRole("button", { name: "Schließen" }).click();
    await expect(menu).toBeHidden();

    await menuButton.click();
    await menu
      .getByRole("navigation", { name: "Hauptmenü" })
      .getByRole("link", { name: "Kontakt", exact: true })
      .click();
    await page.waitForURL("**/kontakt");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});

test.describe("privacy of the home page", () => {
  for (const { name, width, height } of VIEWPORTS) {
    test(`everything comes from our own domain and no cookie is set at ${name}`, async ({
      page,
      context,
      baseURL,
    }) => {
      // Both home pages load the 3D scene; at 1440 px with the 2K wood,
      // which a headless browser decodes and draws in software (about 23 s
      // alone, more in a parallel run). The same time as wardrobe.spec.ts.
      test.setTimeout(60_000);
      await page.setViewportSize({ width, height });
      const hosts = new Set<string>();
      page.on("request", (request) => {
        const { protocol, host } = new URL(request.url());
        if (protocol === "http:" || protocol === "https:") {
          hosts.add(host);
        }
      });

      for (const path of HOME_PAGES) {
        await openAndScroll(page, path);
      }

      expect([...hosts]).toEqual([new URL(baseURL ?? "").host]);
      expect(await context.cookies()).toEqual([]);
    });
  }
});

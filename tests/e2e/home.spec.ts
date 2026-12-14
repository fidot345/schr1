import { expect, test } from "@playwright/test";
import de from "../../messages/de.json" with { type: "json" };
import en from "../../messages/en.json" with { type: "json" };
import {
  expectCardDrawings,
  expectDrawing,
  expectOnlyDrawings,
} from "./support/drawings";
import {
  axeViolations,
  openAndScroll,
  watchConsole,
} from "./support/page-checks";

/*
 * The home page on a desktop and on a phone: no console messages, no axe
 * violations, the phone menu works with the keyboard, and nothing comes from
 * another domain or sets a cookie. docs/REDESIGN.md, session 6. And it shows
 * the content of Payload: the pictures drawn in code with their captions
 * from messages, the texts of the seed (seed/data.ts) in both languages, no
 * placeholder text. Since session D4 no photo from Payload is left on the
 * page (docs/css-visuals-analysis.md, 4); the finished wardrobe follows in D5.
 */

/**
 * The pictures drawn in code on the home page, by the section they are in
 * (its aria-labelledby): the images with their caption, and how many
 * decorative ones the cards have.
 */
const IMAGES = {
  de: {
    "hero-titel": de.Visuals.werkbank,
    "jobs-titel": de.Visuals.werkbank,
    "familie-titel": de.Visuals.werkbank,
  },
  en: {
    "hero-titel": en.Visuals.werkbank,
    "jobs-titel": en.Visuals.werkbank,
    "familie-titel": en.Visuals.werkbank,
  },
} as const;

const DECORATIVE = { "leistungen-titel": 4, "projekte-titel": 3 } as const;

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
    test(`no photo from Payload is left at ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      for (const path of HOME_PAGES) {
        await openAndScroll(page, path);

        await expectOnlyDrawings(page.locator("main"));
        await expect(page.locator('main img[src*="/api/media/"]')).toHaveCount(
          0,
        );
      }
    });
  }

  for (const path of HOME_PAGES) {
    test(`${path} draws every picture in code`, async ({ page }) => {
      await page.goto(path);
      const section = (id: string) =>
        page.locator(`section[aria-labelledby="${id}"]`);

      // First screen, careers and about: one image each, the file of its
      // drawing with its caption from messages, in a frame of the photo's
      // size.
      for (const [id, caption] of Object.entries(
        IMAGES[path === "/" ? "de" : "en"],
      )) {
        await expectDrawing(section(id), caption);
      }
      // Only the first screen's picture loads first.
      await expect(page.locator('main img[fetchpriority="high"]')).toHaveCount(
        1,
      );
      await expect(
        section("hero-titel").locator('img[fetchpriority="high"]'),
      ).toHaveCount(1);

      // The cards of the services and the projects: decorative drawings,
      // the heading names each link.
      for (const [id, cards] of Object.entries(DECORATIVE)) {
        await expectCardDrawings(section(id), cards);
      }
    });
  }

  for (const path of HOME_PAGES) {
    test(`${path} has no photo stand-ins and no placeholder text`, async ({
      page,
    }) => {
      await page.goto(path);

      await expect(page.locator(".photo-placeholder")).toHaveCount(0);
      // Every drawing that is an image is named by its caption from
      // messages, which says it is a drawing and never a stand-in.
      const captions = Object.values(
        (path === "/" ? de : en).Visuals,
      ) as string[];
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
      // The text of the page, without the scripts that carry all messages
      // and without <noscript>: with JavaScript on, the still picture of
      // the scene is raw markup there.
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

test.describe("phone menu at 390 px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("opens and closes with the keyboard", async ({ page }) => {
    await page.goto("/");
    const menuButton = page.getByRole("button", { name: "Menü" });
    const menu = page.getByRole("dialog", { name: "Menü" });
    await expect(menu).toBeHidden();

    // Enter opens it; focus moves to "Schließen" and stays inside the menu.
    await menuButton.focus();
    await page.keyboard.press("Enter");
    await expect(menu).toBeVisible();
    await expect(menuButton).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("button", { name: "Schließen" })).toBeFocused();
    for (let tab = 0; tab < 10; tab += 1) {
      await page.keyboard.press("Tab");
      expect(
        await menu.evaluate((dialog) =>
          dialog.contains(document.activeElement),
        ),
      ).toBe(true);
    }

    // Esc closes it and gives the focus back to "Menü".
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(menuButton).toBeFocused();
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");

    // Space opens it again, Enter on "Schließen" closes it.
    await page.keyboard.press("Space");
    await expect(menu).toBeVisible();
    await page.getByRole("button", { name: "Schließen" }).focus();
    await page.keyboard.press("Enter");
    await expect(menu).toBeHidden();
    await expect(menuButton).toBeFocused();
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

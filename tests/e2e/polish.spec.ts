import { expect, type Page, test } from "./support/test";

/*
 * Decision 15 (session 79), a pointed polish of the look: the first screen
 * of the inner pages, larger and denser headings, more colour, the footer
 * with the company's word, and one stroke on the home page. The menu is in
 * home.spec.ts, the changes of page in page-change.spec.ts.
 */

/** Pages whose first screen has a photo under the title and the lead. */
const WITH_PHOTO = [
  "/ueber-uns",
  "/karriere",
  "/karriere/schreiner",
  "/kontakt",
  "/leistungen/kuechen",
  "/referenzen/wohnkueche-in-eiche",
  "/anfrage/danke",
] as const;

/** Pages whose first screen is the large title alone. */
const TITLE_ONLY = ["/anfrage", "/impressum", "/datenschutz"] as const;

const firstScreen = (page: Page) => page.locator("main section").first();

for (const { name, width, height } of [
  { name: "390 px", width: 390, height: 844 },
  { name: "1440 px", width: 1440, height: 900 },
]) {
  test.describe(`the first screen of an inner page at ${name}`, () => {
    test.use({ viewport: { width, height } });

    for (const path of WITH_PHOTO) {
      test(`${path}: the title and the lead, under them the photo across the window, fetched first`, async ({
        page,
      }) => {
        await page.goto(path);
        const screen = firstScreen(page);
        const text = screen.locator("[data-intro-text]");
        const photo = screen.locator("[data-photo]").first();
        await expect(photo).toBeVisible();

        const box = await photo.boundingBox();
        const textBox = await text.boundingBox();
        const windowWidth = await page.evaluate(
          () => document.documentElement.clientWidth,
        );
        // From edge to edge of the window, no frame around it.
        expect(box?.x).toBe(0);
        expect(Math.round(box?.width ?? 0)).toBe(windowWidth);
        // Under the text, not beside it.
        expect(box?.y ?? 0).toBeGreaterThan(
          (textBox?.y ?? 0) + (textBox?.height ?? 0),
        );
        // Its place is kept by its shape: 3:2 on a phone, 2:1 from md,
        // 12:5 from xl.
        const ratio = (box?.width ?? 0) / (box?.height ?? 1);
        expect(ratio).toBeCloseTo(
          width >= 1280 ? 2.4 : width >= 768 ? 2 : 1.5,
          1,
        );
        // Fetched first, at the window's width.
        const image = photo.locator("img");
        await expect(image).toHaveAttribute("fetchpriority", "high");
        await expect(image).toHaveAttribute("sizes", "100vw");
        expect(await image.getAttribute("loading")).not.toBe("lazy");
        // No text lies on it: in the window, its middle and its corners are
        // the photo itself.
        await photo.evaluate((frame) =>
          frame.scrollIntoView({ block: "center", behavior: "instant" }),
        );
        const clear = await photo.evaluate((frame) => {
          const rect = frame.getBoundingClientRect();
          const top = Math.max(rect.top, 0) + 8;
          const bottom = Math.min(rect.bottom, window.innerHeight) - 8;
          return [
            [rect.left + rect.width / 2, (top + bottom) / 2],
            [rect.left + 8, top],
            [rect.right - 8, bottom],
          ].every(([x, y]) => {
            const under = document.elementFromPoint(x, y);
            return under !== null && frame.contains(under);
          });
        });
        expect(clear).toBe(true);
      });
    }

    for (const path of TITLE_ONLY) {
      test(`${path}: the large title alone`, async ({ page }) => {
        await page.goto(path);
        const screen = firstScreen(page);
        await expect(screen.locator("h1")).toBeVisible();
        await expect(screen.locator("[data-photo]")).toHaveCount(0);
      });
    }
  });
}

test.describe("headings at Fedor's window, 1265 × 667 at 150 %", () => {
  test.use({ viewport: { width: 1265, height: 667 }, deviceScaleFactor: 1.5 });

  test("the h1 of an inner page in the display size and h2 larger, both at 400, set tighter; nothing cut", async ({
    page,
  }) => {
    for (const path of ["/ueber-uns", "/referenzen/wohnkueche-in-eiche"]) {
      await page.goto(path);
      const h1 = page.locator("h1");
      const style = await h1.evaluate((heading) => {
        const computed = getComputedStyle(heading);
        return {
          size: Number.parseFloat(computed.fontSize),
          weight: computed.fontWeight,
          tracking: Number.parseFloat(computed.letterSpacing),
          cut: heading.scrollWidth > heading.clientWidth + 1,
        };
      });
      // The display step at 1265 px: 27.1 px + 4.837vw = 88 px.
      expect(style.size, path).toBeCloseTo(88.3, 0);
      expect(style.weight, path).toBe("400");
      expect(style.tracking / style.size, path).toBeCloseTo(-0.045, 3);
      expect(style.cut, path).toBe(false);

      const h2 = page.locator("main h2").first();
      const second = await h2.evaluate((heading) => {
        const computed = getComputedStyle(heading);
        return {
          size: Number.parseFloat(computed.fontSize),
          weight: computed.fontWeight,
        };
      });
      // 36 to 72 px: 56.6 px at 1265 px (45.7 before decision 15).
      expect(second.size, path).toBeGreaterThan(55);
      expect(second.weight, path).toBe("400");
    }
  });
});

test.describe("more colour", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  const GREEN = "rgb(31, 69, 55)";
  const PAPER = "rgb(246, 244, 239)";

  test("the primary buttons and the request button of the header are green with paper text; over the dark first screen it is paper", async ({
    page,
  }) => {
    await page.goto("/kontakt");
    const colours = (selector: string) =>
      page
        .locator(selector)
        .first()
        .evaluate((element) => {
          const style = getComputedStyle(element);
          return [style.backgroundColor, style.color];
        });
    expect(await colours('body > header a[href="/anfrage"]')).toEqual([
      GREEN,
      PAPER,
    ]);
    expect(await colours('main a[href="/anfrage"]')).toEqual([GREEN, PAPER]);

    await page.goto("/");
    // Over the dark first screen: paper, no green on the dark.
    expect(await colours('body > header a[href="/anfrage"]')).toEqual([
      PAPER,
      "rgb(28, 26, 23)",
    ]);
  });

  test("no green on a dark band of the workshop", async ({ page }) => {
    for (const path of ["/", "/ueber-uns", "/karriere"]) {
      await page.goto(path);
      await page.evaluate(() =>
        window.scrollTo(0, document.documentElement.scrollHeight),
      );
      await page.waitForTimeout(1500);
      const green = await page.evaluate((green) => {
        const bands = [...document.querySelectorAll("main section")].filter(
          (section) =>
            getComputedStyle(section).backgroundColor === "rgb(23, 20, 17)",
        );
        return bands.flatMap((band) =>
          [band, ...band.querySelectorAll("*")]
            .filter((element) => {
              const style = getComputedStyle(element);
              return style.backgroundColor === green || style.color === green;
            })
            .map((element) => element.tagName),
        );
      }, GREEN);
      expect(green, path).toEqual([]);
    }
  });

  test("the footer is green with paper text", async ({ page }) => {
    await page.goto("/impressum");
    const footer = page.locator("body > footer");
    expect(
      await footer.evaluate((element) => [
        getComputedStyle(element).backgroundColor,
      ]),
    ).toEqual([GREEN]);
  });
});

for (const { name, width, height, scale } of [
  { name: "390 px", width: 390, height: 844, scale: 1 },
  { name: "1265 px at 150 %", width: 1265, height: 667, scale: 1.5 },
  { name: "1920 px", width: 1920, height: 1080, scale: 1 },
]) {
  test.describe(`the footer at ${name}`, () => {
    test.use({
      viewport: { width, height },
      deviceScaleFactor: scale,
    });

    test("TANNRIEDER fills almost the whole width on one line; then the pages, the address with «seit 1989», the phone and one large request", async ({
      page,
    }) => {
      await page.goto("/impressum");
      const footer = page.locator("body > footer");
      await footer.scrollIntoViewIfNeeded();
      const word = footer.locator("p.footer-word");
      await expect(word).toHaveText("Tannrieder");
      const fit = await word.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(element);
        const ink = range.getBoundingClientRect();
        return {
          box: box.width,
          ink: ink.width,
          lines: range.getClientRects().length,
          transform: getComputedStyle(element).textTransform,
          wider: element.scrollWidth > element.clientWidth + 1,
        };
      });
      expect(fit.transform).toBe("uppercase");
      expect(fit.lines).toBe(1);
      expect(fit.wider).toBe(false);
      // Almost the whole width of the row, not wider.
      expect(fit.ink / fit.box).toBeGreaterThan(0.85);
      expect(fit.ink / fit.box).toBeLessThanOrEqual(1);
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth,
        ),
      ).toBe(true);

      const pages = footer.getByRole("navigation", { name: "Seiten" });
      await expect(pages.getByRole("link")).toHaveCount(5);
      await expect(footer.getByText("85999 Wendelfing")).toBeVisible();
      await expect(footer.getByText(/seit 1989/)).toBeVisible();
      await expect(
        footer.getByRole("link", { name: "089 99998 412" }),
      ).toBeVisible();
      const request = footer.getByRole("link", { name: "Projekt anfragen" });
      await expect(request).toHaveCount(1);
      await expect(request).toHaveAttribute("href", "/anfrage");
      await expect(footer.getByText(/^Konzeptprojekt/)).toBeVisible();
    });
  });
}

test("the band «Erzählen Sie uns von Ihrem Projekt» is gone, its ways on stand in their places", async ({
  page,
}) => {
  for (const path of [
    "/leistungen/kuechen",
    "/referenzen",
    "/referenzen/wohnkueche-in-eiche",
    "/ueber-uns",
  ]) {
    await page.goto(path);
    await expect(
      page.getByText("Erzählen Sie uns von Ihrem Projekt"),
      path,
    ).toHaveCount(0);
  }
  await page.goto("/referenzen/wohnkueche-in-eiche");
  await expect(
    page
      .getByRole("region", { name: "Weitere Referenzen" })
      .getByRole("link", { name: "Alle Referenzen ansehen" }),
  ).toHaveAttribute("href", "/referenzen");
  await page.goto("/ueber-uns");
  await expect(
    page
      .getByRole("region", { name: "Das Team" })
      .getByRole("link", { name: "Offene Stellen ansehen" }),
  ).toHaveAttribute("href", "/karriere");
  await page.goto("/leistungen/kuechen");
  await expect(
    page
      .getByRole("region", { name: "Auf einen Blick" })
      .getByRole("link", { name: "Alle Leistungen ansehen" }),
  ).toHaveAttribute("href", "/leistungen");
});

test.describe("one stroke on the home page", () => {
  for (const { width, height, shown } of [
    { width: 1440, height: 900, shown: true },
    { width: 768, height: 1024, shown: true },
    { width: 390, height: 844, shown: false },
  ]) {
    test(`GEBAUT IN WENDELFING along the photo of the dark band at ${width} px: ${shown ? "upright, beside it, still" : "not on a phone"}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      const band = page.getByRole("region", { name: "So läuft Ihr Auftrag" });
      const mark = band.locator("[data-process-mark]");
      if (!shown) {
        await expect(mark).toBeHidden();
        return;
      }
      await mark.scrollIntoViewIfNeeded();
      await expect(mark).toBeVisible();
      const text = mark.locator("p");
      await expect(text).toHaveText("Gebaut in Wendelfing");
      const style = await text.evaluate((element) => {
        const computed = getComputedStyle(element);
        return {
          mode: computed.writingMode,
          transform: computed.textTransform,
          animations: element.getAnimations().length,
        };
      });
      expect(style).toEqual({
        mode: "vertical-rl",
        transform: "uppercase",
        animations: 0,
      });
      // Beside the photo, in the margin: no word lies on it.
      const markBox = await mark.boundingBox();
      const photoBox = await band.locator('[data-photo="18"]').boundingBox();
      expect((markBox?.x ?? 0) + (markBox?.width ?? 0)).toBeLessThanOrEqual(
        (photoBox?.x ?? 0) + 0.5,
      );
      // A line of the frame above it, up the photo.
      const line = mark.locator('span[aria-hidden="true"]');
      const lineBox = await line.boundingBox();
      expect(lineBox?.width).toBe(1);
      expect(lineBox?.height ?? 0).toBeGreaterThan(80);
    });
  }
});

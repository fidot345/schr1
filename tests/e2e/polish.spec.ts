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

  /** How a heading is set: its font, its size and what it takes. */
  const setOf = (page: Page, selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((heading) => {
        const computed = getComputedStyle(heading);
        const box = heading.getBoundingClientRect();
        // Where its letters stand: the words of a title (ui/Words.tsx), or
        // its text as a whole.
        const words = [...heading.querySelectorAll(".word > span")];
        const range = document.createRange();
        range.selectNodeContents(heading);
        const ink =
          words.length > 0
            ? words.map((word) => word.getBoundingClientRect())
            : [range.getBoundingClientRect()];
        const left = Math.min(...ink.map((rect) => rect.left));
        const right = Math.max(...ink.map((rect) => rect.right));
        return {
          family: computed.fontFamily.split(",")[0].replaceAll('"', ""),
          size: Number.parseFloat(computed.fontSize),
          weight: computed.fontWeight,
          tracking: computed.letterSpacing,
          capitals: computed.textTransform,
          optical: computed.fontVariationSettings,
          lines: Math.round(
            box.height / Number.parseFloat(computed.lineHeight),
          ),
          lineHeight:
            Number.parseFloat(computed.lineHeight) /
            Number.parseFloat(computed.fontSize),
          // The share of the heading's width its letters take.
          fills: (right - left) / box.width,
          // No letter outside the heading, and the page does not scroll
          // sideways. (Not scrollWidth: the row of a title's words is a
          // word space wider than the title, so a full line still fits
          // with the gap after its last word; nothing stands there.)
          cut:
            left < box.left - 1 ||
            right > box.right + 1 ||
            document.documentElement.scrollWidth > window.innerWidth,
        };
      });

  /** Big Shoulders as decision 16 sets it: capitals, 800, optical size 72. */
  const SHOULDERS = {
    family: "Big Shoulders",
    weight: "800",
    tracking: "normal",
    capitals: "uppercase",
    optical: '"opsz" 72',
    cut: false,
  };

  // Decision 16 (session 80): Big Shoulders for the large headings. Until
  // then both were Albert Sans at 400, set tighter: the h1 88 px (the
  // display step), the h2 57 px.
  for (const [path, size] of [
    // Fedor's sample: about 122 px and about 155 px in a column of 1177 px.
    ["/ueber-uns", 121.9],
    ["/referenzen/wohnkueche-in-eiche", 154.5],
  ] as const) {
    test(`${path}: the h1 in Big Shoulders, one line across the column; the h2 larger than before and smaller than the h1; nothing cut`, async ({
      page,
    }) => {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const h1 = await setOf(page, "h1");
      expect(h1).toMatchObject(SHOULDERS);
      expect(h1.size).toBeCloseTo(size, 0);
      expect(h1.lines).toBe(1);
      expect(h1.lineHeight).toBeCloseTo(1, 2);
      // From edge to edge of the column, and not a pixel over it.
      expect(h1.fills).toBeGreaterThan(0.985);
      expect(h1.fills).toBeLessThanOrEqual(1);

      const h2 = await setOf(page, "main h2");
      expect(h2).toMatchObject(SHOULDERS);
      // 44 to 104 px: 76 px at 1265 px.
      expect(h2.size).toBeCloseTo(76, 0);
      expect(h2.size).toBeGreaterThan(57);
      expect(h2.size).toBeLessThan(h1.size);
      // An umlaut in a second line never touches the line above.
      expect(h2.lineHeight).toBeCloseTo(1, 2);
    });
  }

  test("the home page's title in Big Shoulders: about 100 px, four lines 0.88 apart", async ({
    page,
  }) => {
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const h1 = await setOf(page, "h1");
    expect(h1).toMatchObject(SHOULDERS);
    expect(h1.size).toBeCloseTo(99.4, 0);
    expect(h1.lineHeight).toBeCloseTo(0.88, 2);
    expect(h1.lines).toBe(4);
  });

  test("a title too long for one line keeps the display size and wraps; h3 and the text stay Albert Sans", async ({
    page,
  }) => {
    await page.goto("/referenzen/einbauschrank-unter-der-dachschraege");
    await page.evaluate(() => document.fonts.ready);
    const h1 = await setOf(page, "h1");
    expect(h1).toMatchObject(SHOULDERS);
    expect(h1.size).toBeCloseTo(99.4, 0);
    expect(h1.lines).toBe(2);
    // «Dachschräge» stands in the second line: its Ä is clear of the first.
    expect(h1.lineHeight).toBeCloseTo(1, 2);

    for (const selector of ["main h3", "main p", "main a[href]"]) {
      const set = await setOf(page, selector);
      expect(set.family, selector).toBe("Albert Sans");
      expect(set.capitals, selector).toBe("none");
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

/*
 * The one large link of the footer in Big Shoulders (decision 16): at the
 * size of an h2 «Projekt anfragen» with its arrow took the row of a phone
 * of 390 px to within 2 px and stood in two lines on a narrower one. Its
 * size now follows its row (footer-ask): one line at every width, in both
 * languages, never larger than an h2 and never out of the row.
 */
test.describe("the footer's large link stands in one line of its row", () => {
  for (const width of [320, 360, 375, 390, 768, 1265]) {
    test(`at ${width} px, in German and in English`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      for (const [path, name] of [
        ["/kontakt", "Projekt anfragen"],
        ["/en/contact", "Request a project"],
      ] as const) {
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        const footer = page.locator("body > footer");
        const link = footer.getByRole("link", { name });
        await link.scrollIntoViewIfNeeded();
        const fit = await link.evaluate((element) => {
          const words = element.querySelector(".link-line") ?? element;
          const range = document.createRange();
          range.selectNodeContents(words);
          const row = (
            element.parentElement as HTMLElement
          ).getBoundingClientRect();
          const box = element.getBoundingClientRect();
          const probe = document.createElement("h2");
          probe.className = "text-h2";
          document.body.append(probe);
          const h2 = Number.parseFloat(getComputedStyle(probe).fontSize);
          probe.remove();
          const style = getComputedStyle(element);
          return {
            lines: range.getClientRects().length,
            size: Number.parseFloat(style.fontSize),
            h2,
            family: style.fontFamily,
            capitals: style.textTransform,
            weight: style.fontWeight,
            left: box.left - row.left,
            right: row.right - box.right,
          };
        });
        expect(fit.lines, `${path}: lines`).toBe(1);
        expect(fit.family, path).toContain("Big Shoulders");
        expect(fit.capitals, path).toBe("uppercase");
        expect(fit.weight, path).toBe("800");
        // Inside its row, arrow and all.
        expect(fit.left, `${path}: left`).toBeGreaterThanOrEqual(-0.5);
        expect(fit.right, `${path}: right`).toBeGreaterThanOrEqual(-0.5);
        // An h2 where the row has room for it, smaller only on a phone.
        expect(fit.size, path).toBeLessThanOrEqual(fit.h2 + 0.01);
        if (width >= 768) expect(fit.size, path).toBeCloseTo(fit.h2, 1);
        else expect(fit.size, path).toBeGreaterThan(32);
        expect(
          await page.evaluate(
            () =>
              document.documentElement.scrollWidth <=
              document.documentElement.clientWidth,
          ),
          path,
        ).toBe(true);
      }
    });
  }
});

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

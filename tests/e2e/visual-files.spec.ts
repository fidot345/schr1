import { DRAWING_SRC } from "./support/drawings";
import { watchConsole } from "./support/page-checks";
import { devices, expect, type Page, test } from "./support/test";

/*
 * The pictures drawn in code as files of the site (src/lib/visual-files.ts,
 * src/app/visuals/[file]/route.ts): each served as SVG and cached for good,
 * nothing of a drawing cut off by the edge of its file, and the tilt only on
 * the picture at the top of a page, only for a mouse, never with reduced
 * motion (AGENTS.md rule 13). Since session 75 the home page shows
 * photographs; the drawings stand on the inner pages until B3.
 */

/** The addresses of the files of the drawings on the open page. */
const drawingsOn = (page: Page): Promise<string[]> =>
  page
    .locator('main img[src^="/visuals/"]')
    .evaluateAll((images) =>
      images.map((image) => image.getAttribute("src") ?? ""),
    );

/**
 * The files of every motif: the services, the projects and the workbench
 * of the about page.
 */
const everyDrawing = async (page: Page): Promise<string[]> => {
  const files: string[] = [];
  for (const path of ["/leistungen", "/referenzen", "/ueber-uns"]) {
    await page.goto(path);
    files.push(...(await drawingsOn(page)));
  }
  return [...new Set(files)];
};

/** The tilt TiltFrame sets on a frame, empty at rest. */
const tiltOf = (page: Page, selector: string): Promise<string> =>
  page
    .locator(selector)
    .first()
    .evaluate((frame) =>
      (frame as HTMLElement).style.getPropertyValue("--tilt-x"),
    );

/** Moves the mouse to the lower right of an element, where the tilt is most. */
const hover = async (page: Page, selector: string) => {
  const element = page.locator(selector).first();
  await element.scrollIntoViewIfNeeded();
  const box = await element.boundingBox();
  if (!box) throw new Error(`${selector} is not on the page`);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.9, {
    steps: 4,
  });
  // One animation frame for the update.
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(resolve)),
  );
};

/** A service page: its picture at the top, and the cards of its projects. */
const SERVICE = "/leistungen/kuechen";
const TOP = 'section[aria-labelledby="leistung-titel"] .visual-frame';
const CARDS = 'section[aria-labelledby="referenzen-titel"] .visual-frame';

test.describe("files of the drawings", () => {
  test("each is SVG of the site, cached for good, and an unknown one is a 404", async ({
    page,
    request,
  }) => {
    const problems = watchConsole(page);
    const files = await everyDrawing(page);

    // The nine motifs: four of the services, four more of one project
    // each, and the workbench.
    expect(files).toHaveLength(9);
    for (const file of files) {
      expect(file).toMatch(DRAWING_SRC);
      const response = await request.get(file);
      expect(response.status(), file).toBe(200);
      expect(response.headers()["content-type"]).toBe(
        "image/svg+xml; charset=utf-8",
      );
      expect(response.headers()["cache-control"]).toBe(
        "public, max-age=31536000, immutable",
      );
      expect(await response.text()).toMatch(/^<svg xmlns=/);
    }
    expect(
      (await request.get("/visuals/werkbank.0000000000.svg")).status(),
    ).toBe(404);
    expect(problems).toEqual([]);
  });

  test("nothing of a drawing reaches past the edge of its file", async ({
    page,
  }) => {
    const files = await everyDrawing(page);

    for (const file of files) {
      // Opened on its own, in a wide window: the small details show too.
      await page.goto(file);
      const { box, view } = await page.evaluate(() => {
        const svg = document.documentElement as unknown as SVGSVGElement;
        const { x, y, width, height } = svg.getBBox();
        const [vx, vy, vw, vh] = (svg.getAttribute("viewBox") ?? "")
          .split(" ")
          .map(Number);
        return {
          box: [x, y, x + width, y + height],
          view: [vx, vy, vx + vw, vy + vh],
        };
      });
      expect(box[0], file).toBeGreaterThanOrEqual(view[0]);
      expect(box[1], file).toBeGreaterThanOrEqual(view[1]);
      expect(box[2], file).toBeLessThanOrEqual(view[2]);
      expect(box[3], file).toBeLessThanOrEqual(view[3]);
    }
  });
});

test.describe("tilt", () => {
  test("only the picture at the top of a page tilts under the mouse, and comes back", async ({
    page,
  }) => {
    const problems = watchConsole(page);
    await page.goto(SERVICE);

    await hover(page, TOP);
    await expect.poll(() => tiltOf(page, TOP)).toMatch(/^-?\d+(\.\d+)?deg$/);
    await page.mouse.move(0, 0);
    await expect.poll(() => tiltOf(page, TOP)).toBe("");

    // The pictures of the cards further down keep still.
    await hover(page, CARDS);
    expect(await tiltOf(page, CARDS)).toBe("");
    expect(problems).toEqual([]);
  });

  test("the home page has no drawing to tilt: its pictures are photographs", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.locator("main .visual-frame")).toHaveCount(0);
    await expect(page.locator("main [data-photo]")).not.toHaveCount(0);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("the picture keeps still", async ({ page }) => {
      await page.goto(SERVICE);

      await hover(page, TOP);
      expect(await tiltOf(page, TOP)).toBe("");
    });
  });

  test.describe("on a phone", () => {
    const { defaultBrowserType: _browser, ...phone } = devices["Pixel 7"];
    test.use(phone);

    test("the picture keeps still", async ({ page }) => {
      await page.goto(SERVICE);
      const frame = page.locator(TOP);

      await frame.tap();
      expect(await tiltOf(page, TOP)).toBe("");
      // And its file is there, loaded first.
      await expect(frame.locator("img")).toHaveAttribute(
        "fetchpriority",
        "high",
      );
    });
  });
});

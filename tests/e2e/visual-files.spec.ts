import { readdirSync } from "node:fs";
import path from "node:path";
import { DRAWING_SRC } from "./support/drawings";
import { watchConsole } from "./support/page-checks";
import { expect, type Page, test } from "./support/test";

/*
 * The pictures drawn in code as files of the site (src/lib/visual-files.ts,
 * src/app/visuals/[file]/route.ts): each served as SVG and cached for good,
 * nothing of a drawing cut off by the edge of its file. Since session 77 no
 * page shows a drawing — the photographs took their place — and nothing of
 * a page tilts; the route, its files and the drawing code stay until B4
 * removes them (docs/upgrade-brief.md).
 */

/**
 * The files of every motif, from the build: the route makes one per motif
 * ahead (generateStaticParams), and no page links to them any more.
 */
const everyDrawing = async (_page: Page): Promise<string[]> =>
  readdirSync(path.join(".next", "server", "app", "visuals"))
    .filter((name) => name.endsWith(".svg.body"))
    .map((name) => `/visuals/${name.replace(/\.body$/, "")}`);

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
  /*
   * Until session 77 the drawing at the top of an inner page tilted under
   * the mouse (TiltVisual). The pages show photographs now, which stand
   * still: no page has a drawing left to tilt.
   */
  for (const page_ of [
    "/",
    "/leistungen",
    "/leistungen/kuechen",
    "/referenzen",
    "/referenzen/wohnkueche-in-eiche",
    "/ueber-uns",
    "/karriere",
  ]) {
    test(`${page_} has no drawing to tilt: its pictures are photographs`, async ({
      page,
    }) => {
      await page.goto(page_);

      await expect(page.locator("main .visual-frame")).toHaveCount(0);
      await expect(page.locator('main img[src^="/visuals/"]')).toHaveCount(0);
      await expect(page.locator("main [data-photo]")).not.toHaveCount(0);
    });
  }
});

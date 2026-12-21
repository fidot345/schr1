import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "./support/test";

/*
 * The smoothness lab (session 76, src/lib/perf-lab.ts) is no part of the
 * site. The build these tests run against is made without PERF_LAB, as the
 * build on Vercel is: it has neither the panel nor its switches, and an
 * address that names a choice of the lab changes nothing.
 */

/** The attribute of the panel (src/components/lab/PerfLab.tsx). */
const PANEL = "data-perf-lab";

/** Where the build keeps what a browser can load. */
const STATIC = path.join(".next", "static");

test("no file of the build carries the panel of the lab", () => {
  const scripts = readdirSync(STATIC, {
    recursive: true,
    encoding: "utf8",
  }).filter((name) => name.endsWith(".js"));
  expect(scripts.length).toBeGreaterThan(0);

  const withPanel = scripts.filter((name) =>
    readFileSync(path.join(STATIC, name), "utf8").includes(PANEL),
  );
  expect(withPanel).toEqual([]);
});

test("an address with a choice of the lab leaves the site as it is", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.goto("/?lab=reveal-off.hover-off.layers-off.photos-on.scene-off");

  await expect(page.locator(`[${PANEL}]`)).toHaveCount(0);
  // The blocks below the first screen wait to appear.
  await expect(
    page.locator('[data-motion-state="waiting"]').first(),
  ).toBeAttached();
  // A photograph does not: it stands in full while its card waits, and
  // the lab's fade (photos-on) is no part of the site (decision 17).
  const photo = page
    .locator('[data-motion="open"][data-motion-state="waiting"] .photo-clip')
    .first();
  await expect(photo).toBeAttached();
  await expect(photo).toHaveCSS("opacity", "1");
  // The 3D scene comes to its section.
  const section = page.locator('section[aria-labelledby="szene-titel"]');
  await section.scrollIntoViewIfNeeded();
  await expect(section.locator("canvas")).toBeAttached({ timeout: 20_000 });
});

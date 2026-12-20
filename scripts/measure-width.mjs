/*
 * Is a page wider than the window, as a visitor's Chrome has it? (session 76)
 *
 *   node scripts/measure-width.mjs http://localhost:3200 [--pages=/,/leistungen]
 *
 * The installed Chrome, maximized, at the scale of this display. The sweep
 * (scripts/sweep.mjs) and the e2e tests set a window of whole CSS pixels;
 * a real window at 150 % is 1264.67 px wide (1897 device pixels), and a
 * block that a script made 1265 px wide sticks out by a third of a pixel:
 * enough for a horizontal scrollbar, too little for scrollWidth, which
 * rounds. So this script asks what a visitor sees: does the window have a
 * horizontal scrollbar (it takes its height from the page), and which
 * boxes reach past the right edge, in fractions of a pixel.
 *
 * The page is walked down in steps of half a window with pauses, so the 3D
 * scene of the home page arrives and pins its panel, and back to the top.
 */

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { chromium } from "playwright";

const base = process.argv[2];
if (!base?.startsWith("http")) {
  console.error("usage: node scripts/measure-width.mjs <base url> [--pages=]");
  process.exit(1);
}
const option = (name) =>
  process.argv
    .find((argument) => argument.startsWith(`--${name}=`))
    ?.slice(name.length + 3);
const pages = (
  option("pages") ?? "/,/leistungen,/referenzen,/ueber-uns,/kontakt"
).split(",");

/** What the window says about its width, and what sticks out. */
const look = () => {
  const root = document.documentElement;
  const width = root.getBoundingClientRect().width;
  // What a box with hidden overflow keeps inside, and what stands in a
  // box fixed to the window, does not make the page wider.
  const held = (element) => {
    for (let box = element.parentElement; box; box = box.parentElement) {
      const style = getComputedStyle(box);
      if (style.overflowX !== "visible" || style.position === "fixed") {
        return true;
      }
    }
    return false;
  };
  const out = [];
  for (const element of document.body.querySelectorAll("*")) {
    const box = element.getBoundingClientRect();
    if (box.width === 0 || box.right <= width + 0.01) continue;
    const style = getComputedStyle(element);
    if (style.position === "fixed" || held(element)) continue;
    out.push({
      what: `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""}.${String(element.className).slice(0, 60)}`,
      right: Math.round(box.right * 100) / 100,
      width: Math.round(box.width * 100) / 100,
      inlineWidth: element.style.width || undefined,
    });
  }
  return {
    y: Math.round(window.scrollY),
    // A horizontal scrollbar takes its height from the page.
    bar: window.innerHeight - root.clientHeight,
    window: Math.round(width * 100) / 100,
    scrollWidth: root.scrollWidth,
    canScrollBy: (() => {
      const before = window.scrollX;
      window.scrollBy({ left: 10, behavior: "instant" });
      const moved = window.scrollX - before;
      window.scrollBy({ left: -moved, behavior: "instant" });
      return Math.round(moved * 100) / 100;
    })(),
    canvas: document.querySelector("canvas") !== null,
    out: out.slice(0, 6),
  };
};

const profile = mkdtempSync(join(tmpdir(), "schr1-width-"));
const context = await chromium.launchPersistentContext(profile, {
  channel: "chrome",
  headless: false,
  viewport: null,
  ignoreDefaultArgs: true,
  args: [
    "--remote-debugging-pipe",
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--start-maximized",
    "about:blank",
  ],
});

let wide = 0;
try {
  const page = context.pages()[0] ?? (await context.newPage());
  for (const path of pages) {
    await page.goto(new URL(path, base).href, { waitUntil: "load" });
    await sleep(1500);
    const seen = [];
    const size = await page.evaluate(() => ({
      inner: [window.innerWidth, window.innerHeight],
      ratio: window.devicePixelRatio,
    }));
    for (let guard = 0; guard < 80; guard++) {
      seen.push(await page.evaluate(look));
      const moved = await page.evaluate(() => {
        const before = window.scrollY;
        window.scrollBy({ top: window.innerHeight / 2, behavior: "instant" });
        return window.scrollY - before;
      });
      // A reader's pause: the scene arrives while the page stands.
      await sleep(700);
      if (moved < 1) break;
    }
    await sleep(2500);
    seen.push(await page.evaluate(look));
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await sleep(800);
    seen.push(await page.evaluate(look));

    const bad = seen.filter(
      (stop) => stop.bar > 0 || stop.canScrollBy > 0 || stop.out.length > 0,
    );
    wide += bad.length;
    console.log(
      `${path}  window ${size.inner.join("x")} at ${size.ratio}, page ${seen[0].window} px wide, ${seen.length} stops, scene: ${seen.some((stop) => stop.canvas)}`,
    );
    if (bad.length === 0) {
      console.log("  no horizontal scrollbar, nothing past the right edge");
    } else {
      const first = bad[0];
      console.log(
        `  WIDER at ${bad.length} of ${seen.length} stops, first at y=${first.y}: scrollbar ${first.bar} px high, the page scrolls sideways by ${first.canScrollBy} px, scrollWidth ${first.scrollWidth}`,
      );
      const boxes = new Map();
      for (const stop of bad) {
        for (const box of stop.out) boxes.set(box.what, box);
      }
      for (const box of boxes.values()) console.log("   ", JSON.stringify(box));
    }
  }
} finally {
  await context.close().catch(() => {});
  await sleep(500);
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
}
process.exit(wide > 0 ? 2 : 0);

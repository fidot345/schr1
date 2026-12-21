import de from "../../messages/de.json" with { type: "json" };
import { axeViolations, watchConsole } from "./support/page-checks";
import { devices, expect, type Page, type Route, test } from "./support/test";

/*
 * "Vom Brett zum Schrank", BRIEF.md section 4: the scroll builds the
 * wardrobe in a pinned panel and back, the captions follow the steps, the
 * 3D code and the wood textures come only near the section and only from
 * our domain, and with reduced motion, without WebGL, without a graphics
 * card to draw it or without JavaScript the still picture stands in its
 * place. A lost WebGL context builds the
 * scene anew, lighter, up to three times; only then, or when the scene does
 * not load, comes the still picture, with a warning that names the cause.
 * A strong phone starts sharp, a weak one with the light scene; the scene
 * measures its frame rate and tells the console where it settled. On a
 * phone the wardrobe fills most of a tall scene. On a low screen the steps
 * other than the current
 * one show their name only. The button of the last step leads to the
 * request form.
 */

const SECTION = 'section[aria-labelledby="szene-titel"]';

/**
 * The first frame of the scene as a picture (session 75), in the panel
 * until the scene draws and in the still picture.
 */
const PICTURE = `${SECTION} [data-scene-picture]`;
/** The file of the two that the frame shows: wide, or tall on a phone. */
const STILL_IMAGE = `${PICTURE} img >> visible=true`;

/**
 * How long the scene may take to arrive and draw its wood. Headless browsers
 * draw WebGL in software; in a parallel local run many of them at once, and
 * the scene then comes after the usual 5 seconds (measured up to about 25
 * from opening the page, with no context lost and no failure, session 36).
 */
const SCENE_ARRIVES = { timeout: 20_000 };
test.describe.configure({ timeout: 60_000 });

/** Scroll lengths of the pin: three screens on a computer, two and a half on a phone. */
const SCREENS = [
  { name: "1440 px", width: 1440, height: 900, screens: 3 },
  { name: "390 px", width: 390, height: 844, screens: 2.5 },
] as const;

/** The number of the marked step, 0 when none is marked. */
const markedStep = (page: Page) =>
  page.locator(SECTION).evaluate((section) => {
    const items = [...section.querySelectorAll("ol > li")];
    return items.findIndex((item) => item.ariaCurrent === "step") + 1;
  });

/** The button of the last step, to the request form. */
const button = (page: Page, name = "Projekt anfragen") =>
  page.locator(SECTION).getByRole("link", { name });

/**
 * The run the browser holds the panel over (position: sticky, session 77)
 * as this window lays it out — on a computer the run after the panel, on a
 * phone the one after the scene — and what it holds: the element before it.
 */
const RUN = "[data-scene-run]";

/** Where the pin starts, on the page: where the held element meets the window's top. */
const pinStart = (page: Page) =>
  page.evaluate(() => {
    const run = [
      ...document.querySelectorAll<HTMLElement>("[data-scene-run]"),
    ].find((element) => element.getClientRects().length > 0);
    const pin = run?.previousElementSibling;
    if (!run || !(pin instanceof HTMLElement)) {
      throw new Error("the panel is not on the page");
    }
    return run.getBoundingClientRect().top + window.scrollY - pin.offsetHeight;
  });

/** The top of what the browser holds, in the window. */
const heldTop = (page: Page) =>
  page.evaluate(() => {
    const run = [
      ...document.querySelectorAll<HTMLElement>("[data-scene-run]"),
    ].find((element) => element.getClientRects().length > 0);
    const pin = run?.previousElementSibling;
    if (!(pin instanceof HTMLElement)) throw new Error("nothing is held");
    return pin.getBoundingClientRect().top;
  });

/**
 * Goes to the section and waits for the still picture. The server renders
 * the panel of the scene with step 1 marked; the browser swaps it for the
 * still picture, which marks no step, so the section element is replaced.
 */
async function showStill(page: Page) {
  await page.evaluate((selector) => {
    document.querySelector(selector)?.scrollIntoView();
  }, SECTION);
  await expect(page.locator(`${SECTION} [aria-current]`)).toHaveCount(0);
}

/** Goes near the section, so the scene loads; the browser holds its panel. */
async function comeNear(page: Page) {
  await page.goto("/");
  await page.locator(SECTION).scrollIntoViewIfNeeded();
  await expect(page.locator(`${SECTION} canvas`)).toBeAttached(SCENE_ARRIVES);
}

/**
 * The scripts the page loads from now on. The answer reads those that have
 * arrived so far to their end: `all` of them, and those with the 3D code
 * (`scene`).
 */
function watchScripts(page: Page) {
  const all: string[] = [];
  const scene: string[] = [];
  const reads: Promise<void>[] = [];
  page.on("response", (response) => {
    if (response.request().resourceType() !== "script") return;
    all.push(response.url());
    reads.push(
      response.text().then(
        (code) => {
          if (code.includes("WebGLRenderer")) scene.push(response.url());
        },
        () => {},
      ),
    );
  });
  return async () => {
    await Promise.all(reads);
    return { all: [...all], scene: [...scene] };
  };
}

/** The wood textures the page loads: their paths and answers. */
function watchTextures(page: Page) {
  const textures: { path: string; status: number }[] = [];
  page.on("response", (response) => {
    const { pathname } = new URL(response.url());
    if (pathname.startsWith("/textures/")) {
      textures.push({ path: pathname, status: response.status() });
    }
  });
  return textures;
}

/** The files of the wood the page asked for, each named once. */
const asked = (textures: { path: string }[]) =>
  [...new Set(textures.map(({ path }) => path))].sort();

/**
 * How often each file of the wood came over the network. The scene asks
 * for a file twice: as an <img>, and again to decode it on another thread
 * (decodedAside, prepare.ts, session 75). The second time the browser has
 * it in its cache and nothing is sent.
 */
const overNetwork = (page: Page) =>
  page.evaluate(() => {
    const times: Record<string, number> = {};
    for (const entry of performance.getEntriesByType(
      "resource",
    ) as PerformanceResourceTiming[]) {
      const { pathname } = new URL(entry.name);
      if (!pathname.startsWith("/textures/")) continue;
      times[pathname] =
        (times[pathname] ?? 0) + (entry.transferSize > 0 ? 1 : 0);
    }
    return times;
  });

/**
 * The four files of the wood drawn in code (scripts/generate-wood.ts):
 * 2K on a computer, 1K on a phone or tablet.
 */
const woodSet = (set: "2k" | "1k") => [
  `/textures/birch/color-${set}.webp`,
  `/textures/oak/color-${set}.webp`,
  `/textures/oak/normal-${set}.webp`,
  `/textures/oak/roughness-${set}.webp`,
];

/** The warning the section leaves when the scene fails, by its code. */
const failureWarning = (code: string) =>
  `warning: [wardrobe-scene] ${code}: the still picture stands in for the 3D scene.`;

/** The warning of the scene each time it is built anew, `rebuild` of 3. */
const rebuildWarning = (code: string, rebuild: number) =>
  `warning: [wardrobe-scene] ${code}: the scene is built anew, lighter (${rebuild} of 3).`;

/** Whether the console has the warning of `code`; an error that caused it comes after it. */
const warned = (problems: string[], code: string) =>
  problems.some((problem) => problem.startsWith(failureWarning(code)));

type Device = { memory: number; cores: number };
/**
 * Makes the browser tell `memory` GiB and `cores` cores, as Chrome on
 * Android does; headless Chromium tells the cores of the machine it runs
 * on. For page.addInitScript, with the device as its argument.
 */
const tellDevice = ({ memory, cores }: Device) => {
  Object.defineProperty(Navigator.prototype, "deviceMemory", {
    get: () => memory,
  });
  Object.defineProperty(Navigator.prototype, "hardwareConcurrency", {
    get: () => cores,
  });
};
const STRONG_PHONE: Device = { memory: 8, cores: 8 };
const WEAK_PHONE: Device = { memory: 2, cores: 8 };

/**
 * Notes on each canvas every width it is given, in `data-widths`: the scene
 * may step down to fewer pixels while a test runs (a software renderer is
 * slow), so where it started is the widest it has been. For
 * page.addInitScript.
 */
const recordCanvasWidths = () => {
  const width = Object.getOwnPropertyDescriptor(
    HTMLCanvasElement.prototype,
    "width",
  );
  const { get, set } = width ?? {};
  if (!get || !set) return;
  Object.defineProperty(HTMLCanvasElement.prototype, "width", {
    configurable: true,
    get,
    set(this: HTMLCanvasElement, value: number) {
      this.dataset.widths = `${this.dataset.widths ?? ""} ${value}`.trim();
      set.call(this, value);
    },
  });
};

/**
 * The canvas of the scene: pixels per CSS pixel now and when it started,
 * and whether its edges are smoothed.
 */
const canvasOf = (page: Page) =>
  page.locator(`${SECTION} canvas`).evaluate((canvas: HTMLCanvasElement) => {
    const widths = (canvas.dataset.widths ?? `${canvas.width}`)
      .split(" ")
      .map(Number);
    return {
      density: canvas.width / canvas.clientWidth,
      start: Math.max(...widths) / canvas.clientWidth,
      antialias: canvas.getContext("webgl2")?.getContextAttributes()?.antialias,
    };
  });

type FrameCounts = { counting: boolean; page: number; scene: number };
/**
 * Counts, while `counting`, the frames of the page and those of them in
 * which WebGL drew: `window.sceneFrames`. The scene's canvas is the only
 * one of the page. For page.addInitScript.
 */
const countFrames = () => {
  const counts: FrameCounts = { counting: false, page: 0, scene: 0 };
  let drew = false;
  const webgl = WebGL2RenderingContext.prototype as unknown as Record<
    string,
    (...args: unknown[]) => unknown
  >;
  for (const name of [
    "drawArrays",
    "drawElements",
    "drawArraysInstanced",
    "drawElementsInstanced",
    "drawRangeElements",
  ]) {
    const draw = webgl[name];
    webgl[name] = function (this: unknown, ...args: unknown[]) {
      drew = true;
      return draw.apply(this, args);
    };
  }
  requestAnimationFrame(function frame() {
    if (counts.counting) {
      counts.page += 1;
      if (drew) counts.scene += 1;
    }
    drew = false;
    requestAnimationFrame(frame);
  });
  Object.assign(window, { sceneFrames: counts });
};
/** Starts or stops the count of countFrames and gives what it has. */
const frameCounts = (page: Page, counting: boolean) =>
  page.evaluate((on) => {
    const counts = (window as unknown as { sceneFrames: FrameCounts })
      .sceneFrames;
    counts.counting = on;
    return { page: counts.page, scene: counts.scene };
  }, counting);

/**
 * Counts the frames the browser drew with the panel of the scene held on
 * screen (pinned: the window is over the run, the browser holds the panel
 * at its top): `window.pinnedFrames`. A message posted from a frame's
 * callback is read right after that frame is drawn, so the count is of
 * what was on screen, not of a state that the same frame put right again.
 * For page.addInitScript.
 */
const countPinnedFrames = () => {
  const counts = window as unknown as { pinnedFrames: number };
  counts.pinnedFrames = 0;
  const drawn = new MessageChannel();
  drawn.port1.onmessage = () => {
    const run = [
      ...document.querySelectorAll<HTMLElement>("[data-scene-run]"),
    ].find((element) => element.getClientRects().length > 0);
    const pin = run?.previousElementSibling;
    if (!run || !(pin instanceof HTMLElement)) return;
    const box = run.getBoundingClientRect();
    if (
      box.top < pin.offsetHeight - 0.5 &&
      box.bottom > pin.offsetHeight + 0.5
    ) {
      counts.pinnedFrames += 1;
    }
  };
  requestAnimationFrame(function frame() {
    drawn.port2.postMessage(null);
    requestAnimationFrame(frame);
  });
};

/**
 * Scrolls on with the wheel, as a visitor does: `steps` notches of 30 px,
 * ten a second, until `enough` says so. The pointer has to be over the page.
 */
async function wheelOn(
  page: Page,
  steps: number,
  enough: () => boolean = () => false,
) {
  for (let step = 0; step < steps && !enough(); step++) {
    await page.mouse.wheel(0, 30);
    await page.waitForTimeout(100);
  }
}

/** The notes of the scene on its frame rate and detail, as the console has them. */
function watchQualityNotes(page: Page): string[] {
  const notes: string[] = [];
  page.on("console", (message) => {
    const text = message.text();
    if (text.startsWith("[wardrobe-scene] quality:")) {
      notes.push(`${message.type()}: ${text}`);
    }
  });
  return notes;
}

/**
 * Longer than the scene may draw on its own to measure itself once it is in
 * view (PROBE_TIME in WardrobeScene.tsx, 3 s), in ms. After this long at
 * rest, a frame of the scene is one the scroll asked for, on any machine.
 */
const PROBE_OVER = 3500;

/**
 * One note of the scene on what it measured and what it draws with now
 * (qualityNote in quality.ts). The step taken back reads "back to 1 pixel
 * …, kept." without a colon; it comes only from a measure during the
 * scroll, and none was ever taken there before session 71.
 */
const QUALITY_NOTE =
  /^info: \[wardrobe-scene\] quality: \d+ fps, (kept: |one step lighter: |hardly more than one step up: back to |the lightest already: )[\d.]+ pixels? per CSS pixel, (real shadows \d+|no real shadows)(, kept)?\.$/;

/**
 * Takes the WebGL context of the scene away, as the browser does on a phone
 * short of memory or after a reset of the GPU, and gives it back after a
 * moment when `restore`. The canvas is marked, so a new one can be told
 * apart from it.
 */
async function loseContext(page: Page, { restore }: { restore: boolean }) {
  return page
    .locator(`${SECTION} canvas`)
    .evaluate(async (canvas: HTMLCanvasElement, restore) => {
      const extension = canvas
        .getContext("webgl2")
        ?.getExtension("WEBGL_lose_context");
      if (!extension) throw new Error("the scene has no context to lose");
      canvas.dataset.lost = "";
      const lost = new Promise((resolve) =>
        canvas.addEventListener("webglcontextlost", resolve, { once: true }),
      );
      extension.loseContext();
      await lost;
      if (restore) setTimeout(() => extension.restoreContext(), 200);
    }, restore);
}

/**
 * Takes the context of the scene away in the middle of its preparation:
 * right as its wait for the graphics process ends for the `wait`-th time
 * (graphicsDone, src/components/wardrobe/prepare.ts). Since session 75 the
 * room without the wardrobe comes first: the first wait is for its
 * shaders, the second for its one frame; the third is for the wood, the
 * light all round is filtered after it. The browser's word of
 * the loss is held back and passed on `toldAfter` milliseconds later: a
 * browser tells in a task of its own, and the next steps of the scene may
 * well run before it, on a context that is gone. Once only: the scene built
 * anew keeps its context.
 */
const loseContextAtWait = ({
  wait,
  toldAfter,
}: {
  wait: number;
  toldAfter: number;
}) => {
  const deleteSync = WebGL2RenderingContext.prototype.deleteSync;
  let waits = 0;
  WebGL2RenderingContext.prototype.deleteSync = function (sync) {
    deleteSync.call(this, sync);
    waits += 1;
    const canvas = this.canvas;
    if (waits !== wait || !(canvas instanceof HTMLCanvasElement)) return;
    canvas.dataset.lost = "";
    const hold = (event: Event) => {
      if (event.target !== canvas) return;
      window.removeEventListener("webglcontextlost", hold, true);
      event.stopImmediatePropagation();
      setTimeout(
        () => canvas.dispatchEvent(new Event("webglcontextlost")),
        toldAfter,
      );
    };
    window.addEventListener("webglcontextlost", hold, true);
    this.getExtension("WEBGL_lose_context")?.loseContext();
  };
};

/** Waits for the scene built anew: a new canvas with the wood drawn, the picture gone. */
async function expectBuiltAnew(page: Page) {
  await expect(page.locator(`${SECTION} canvas[data-lost]`)).toHaveCount(
    0,
    SCENE_ARRIVES,
  );
  await expect(page.locator(`${SECTION} canvas`)).toHaveCount(1);
  await expect(page.locator(PICTURE)).toHaveCount(0, SCENE_ARRIVES);
}

/**
 * Chrome's own notice when the photo of the first screen, preloaded, is not
 * drawn within a few seconds: with a phone's pixel density it comes while
 * a test is still busy further down. Not a message of the scene.
 */
const PRELOAD_NOTICE = "was preloaded using link preload but not used";

/** The still picture in place of the panel: picture, all six captions, the button. */
async function expectStill(page: Page) {
  await expect(page.locator(`${SECTION} canvas`)).toHaveCount(0);
  await expect(page.locator(RUN)).toHaveCount(0);
  // The still picture is the scene's last frame: the finished wardrobe.
  await expect(page.locator(STILL_IMAGE)).toHaveAttribute(
    "alt",
    de.HomePage.sceneStillAlt,
  );
  await expect(page.locator(`${SECTION} ol > li`)).toHaveCount(6);
  for (const item of await page.locator(`${SECTION} ol > li`).all()) {
    await expect(item).toBeVisible();
    await expect(item).not.toHaveAttribute("aria-current");
  }
  await expect(button(page)).toBeVisible();
}

/** Whether the text under each caption's name can be seen (not only read by a screen reader). */
const shownTexts = (page: Page) =>
  page
    .locator(`${SECTION} ol > li`)
    .evaluateAll((items) =>
      items.map(
        (item) =>
          (item.querySelector("p:last-child")?.getBoundingClientRect().height ??
            0) > 1,
      ),
    );

for (const { name, width, height, screens } of SCREENS) {
  test.describe(`the scene at ${name}`, () => {
    test.use({ viewport: { width, height } });

    test("builds the wardrobe step by step and takes it apart again", async ({
      page,
    }) => {
      const problems = watchConsole(page);
      await comeNear(page);
      // The wood in place first: a headless browser decodes and uploads the
      // 2K wood in software, seconds in a parallel run, and the scroll would
      // wait for it (the loading has tests of its own).
      await expect(page.locator(PICTURE)).toHaveCount(0, SCENE_ARRIVES);
      const start = await pinStart(page);
      const length = screens * height;

      // Down: the panel stays at the top, the marked step follows the scroll.
      const seen: number[] = [];
      for (const progress of [0.02, 0.25, 0.48, 0.65, 0.82, 0.98]) {
        await page.evaluate(
          (y) => window.scrollTo(0, y),
          start + progress * length,
        );
        await expect.poll(() => markedStep(page)).toBe(seen.length + 1);
        seen.push(await markedStep(page));
        // The browser holds the panel in the same frame as the scroll.
        expect(Math.abs(await heldTop(page))).toBeLessThan(1);
        // The marked caption is on screen, the last one too.
        await expect(
          page.locator(`${SECTION} li[aria-current="step"]`),
        ).toBeInViewport({ ratio: 1 });
        // The button comes only with the finished wardrobe.
        if (seen.length < 6) await expect(button(page)).toBeHidden();
      }
      expect(seen).toEqual([1, 2, 3, 4, 5, 6]);
      await expect(button(page)).toBeVisible();
      await expect(button(page)).toBeInViewport();

      // Up again: back to the first step, the button goes again.
      await page.evaluate((y) => window.scrollTo(0, y), start);
      await expect.poll(() => markedStep(page)).toBe(1);
      await expect(button(page)).toBeHidden();

      // After the last step the page goes on.
      await page.evaluate(
        (y) => window.scrollTo(0, y),
        start + length + height,
      );
      await expect(page.locator("#projekte")).toBeInViewport();

      expect(problems).toEqual([]);
    });

    test("gives the scene most of the window", async ({ page }) => {
      await comeNear(page);
      // Drawn, so sized: a canvas fresh in the page is 300 × 150.
      await expect(page.locator(PICTURE)).toHaveCount(0, SCENE_ARRIVES);
      const box = await page.locator(`${SECTION} canvas`).boundingBox();
      if (!box) throw new Error("the scene has no canvas");

      // A computer: three fifths of the row next to the captions, all the
      // height under the header. A phone: the width, above one caption.
      expect(box.height / height).toBeGreaterThanOrEqual(0.6);
      expect(box.width / width).toBeGreaterThanOrEqual(
        width >= 768 ? 0.45 : 0.88,
      );
    });

    test("hides the canvas from screen readers and has no axe violations", async ({
      page,
    }) => {
      await comeNear(page);

      await expect(
        page
          .locator(`${SECTION} canvas`)
          .locator("xpath=ancestor::div[@aria-hidden='true']"),
      ).toHaveCount(1);
      await expect(page.locator(`${SECTION} ol > li`)).toHaveCount(6);
      expect(await axeViolations(page)).toEqual([]);
    });

    test("leads from the finished wardrobe to the request form", async ({
      page,
    }) => {
      await comeNear(page);
      const start = await pinStart(page);
      await page.evaluate(
        (y) => window.scrollTo(0, y),
        start + 0.98 * screens * height,
      );
      await expect.poll(() => markedStep(page)).toBe(6);
      await expect(button(page)).toBeVisible();
      expect(await axeViolations(page)).toEqual([]);

      await button(page).click();
      await expect(page).toHaveURL(/\/anfrage$/);
    });
  });
}

test.describe("loading", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  /*
   * On a computer the panel starts less than a screen below the first
   * one: being near is not enough, or the scene would load as the page
   * opens (docs/upgrade-brief.md, defect 1). scripts/measure-scene.mjs
   * measures the same with ten seconds of waiting and the long tasks.
   */
  for (const { width, height } of [
    { width: 390, height: 844 },
    { width: 1280, height: 720 },
    { width: 1440, height: 900 },
    { width: 1920, height: 1080 },
  ]) {
    test(`brings the 3D code only when the visitor scrolls towards the section at ${width} x ${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const scripts = watchScripts(page);
      await page.goto("/");
      await page.waitForLoadState("load");
      // Nobody scrolls: the page is read, the mouse moves over it.
      await page.mouse.move(width / 2, height / 2);
      await page.waitForTimeout(3000);
      const atRest = await scripts();
      expect(atRest.scene).toEqual([]);
      await expect(page.locator(`${SECTION} canvas`)).toHaveCount(0);
      await expect(page.locator(STILL_IMAGE)).toHaveAttribute(
        "alt",
        de.HomePage.sceneImageAlt,
      );

      await page.locator(SECTION).scrollIntoViewIfNeeded();
      await expect(page.locator(`${SECTION} canvas`)).toBeAttached(
        SCENE_ARRIVES,
      );
      const loaded = await scripts();
      expect(loaded.all.length).toBeGreaterThan(atRest.all.length);
      expect(loaded.scene.length).toBeGreaterThan(0);
      // Once the scene draws, the picture goes.
      await expect(page.locator(PICTURE)).toHaveCount(0, SCENE_ARRIVES);
    });
  }

  /*
   * From another page of the site: the router puts the home page at its
   * top, and that scroll is not the visitor's. Only on a computer the
   * panel is near enough for it to matter.
   */
  for (const { width, height } of [
    { width: 1440, height: 900 },
    { width: 1920, height: 1080 },
  ]) {
    test(`does not bring the 3D code when the home page opens from a page scrolled down at ${width} x ${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const scripts = watchScripts(page);
      await page.goto("/leistungen");
      await page.waitForLoadState("load");
      // The page runs its scripts: the link then opens the home page in place.
      await expect
        .poll(() => page.locator('[data-motion-state="waiting"]').count())
        .toBeGreaterThan(0);
      await page.evaluate(() => {
        Object.assign(window, { cameFrom: location.pathname });
        window.scrollTo({ top: 600, behavior: "instant" });
      });
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThan(0);

      await page.locator("header a[href='/']").first().click();
      await expect(page.locator(SECTION)).toBeAttached();
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
      // Nobody scrolls: the page is read, the mouse moves over it.
      await page.mouse.move(width / 2, height / 2);
      await page.waitForTimeout(3000);
      // The page may hear of the scroll that put it at its top only now
      // (the router scrolls before the section listens, most of the time).
      await page.evaluate(() => window.dispatchEvent(new Event("scroll")));
      await page.waitForTimeout(1000);
      // The same document all along, not a page loaded afresh.
      expect(
        await page.evaluate(
          () => (window as unknown as { cameFrom?: string }).cameFrom,
        ),
      ).toBe("/leistungen");
      expect((await scripts()).scene).toEqual([]);
      await expect(page.locator(`${SECTION} canvas`)).toHaveCount(0);
      await expect(page.locator(PICTURE)).toHaveCount(1);

      // The visitor scrolls: the scene comes as on a page opened afresh.
      await page.locator(SECTION).scrollIntoViewIfNeeded();
      await expect(page.locator(`${SECTION} canvas`)).toBeAttached(
        SCENE_ARRIVES,
      );
      await expect(page.locator(PICTURE)).toHaveCount(0, SCENE_ARRIVES);
    });
  }

  test("keeps the picture over the canvas until the scene is drawn", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.locator(SECTION).scrollIntoViewIfNeeded();
    const canvas = page.locator(`${SECTION} canvas`);
    await expect(canvas).toBeAttached(SCENE_ARRIVES);
    // While the picture stands, the canvas is not shown: a browser without
    // a graphics card would wait for every frame of a canvas it shows.
    const shown = () =>
      page.evaluate(
        ([section, picture]) => ({
          picture: document.querySelector(picture) !== null,
          canvas:
            document.querySelector(`${section} canvas`)?.checkVisibility({
              visibilityProperty: true,
            }) ?? false,
        }),
        [SECTION, PICTURE],
      );
    const seen = [await shown()];
    while (seen[seen.length - 1].picture) {
      await page.waitForTimeout(50);
      seen.push(await shown());
    }
    for (const moment of seen) expect(moment.canvas).toBe(!moment.picture);
    await expect(canvas).toBeVisible();
  });

  // The phone layout takes the 1K wood, a computer the 2K wood.
  for (const { width, height, set } of [
    { width: 390, height: 844, set: "1k" },
    { width: 1440, height: 900, set: "2k" },
  ] as const) {
    test(`takes the ${set} wood at ${width} px from our own domain and nothing from others`, async ({
      page,
      baseURL,
    }) => {
      await page.setViewportSize({ width, height });
      const textures = watchTextures(page);
      const foreign: string[] = [];
      page.on("request", (request) => {
        const url = request.url();
        if (!url.startsWith(baseURL ?? "") && !url.startsWith("data:")) {
          foreign.push(url);
        }
      });

      await page.goto("/");
      await page.locator(SECTION).scrollIntoViewIfNeeded();
      // The picture stays until the wardrobe has its wood.
      await expect(page.locator(PICTURE)).toHaveCount(0, SCENE_ARRIVES);

      expect(asked(textures)).toEqual(woodSet(set));
      expect(textures.every(({ status }) => status === 200)).toBe(true);
      // Each file once over the network, whatever is read from the cache.
      expect(await overNetwork(page)).toEqual(
        Object.fromEntries(woodSet(set).map((path) => [path, 1])),
      );
      expect(foreign).toEqual([]);
    });
  }
});

test.describe("opened below the section", () => {
  for (const { name, width, height } of SCREENS) {
    test(`keeps the projects in view while the scene arrives at ${name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/#projekte");
      await expect(page.locator(`${SECTION} canvas`)).toBeAttached(
        SCENE_ARRIVES,
      );

      await expect(page.locator("#projekte")).toBeInViewport();
      // Past the pin, the scene shows the finished wardrobe.
      await expect.poll(() => markedStep(page)).toBe(6);
    });

    test(`never draws the panel over the projects while the scene arrives at ${name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.addInitScript(countPinnedFrames);
      await page.goto("/#projekte");
      await expect(page.locator(`${SECTION} canvas`)).toBeAttached(
        SCENE_ARRIVES,
      );
      // The timeline has come and stands at its end, as the window does.
      await expect.poll(() => markedStep(page)).toBe(6);
      await expect(page.locator("#projekte")).toBeInViewport();

      // The window never was inside the pin: no frame had the panel held
      // on screen, over the projects the visitor came for.
      expect(
        await page.evaluate(
          () => (window as unknown as { pinnedFrames: number }).pinnedFrames,
        ),
      ).toBe(0);
    });
  }
});

test.describe("scrolled into the section without a pause", () => {
  /*
   * The browser holds the panel from the first paint (position: sticky,
   * session 77), the timeline comes as the visitor heads for the section;
   * the 3D code, the canvas and all that is heavy wait until the page
   * stands (session 76). The story starts where the scroll has come to.
   */
  test("finds the panel pinned with the picture, and gets the scene at the first pause, at the step the scroll has reached", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const scripts = watchScripts(page);
    await page.goto("/");
    await page.mouse.move(720, 450);

    // On and on, 600 px a second, until the second step is under way.
    const read = () =>
      page.locator(SECTION).evaluate((section) => {
        const run = section.querySelector('[data-scene-run="desktop"]');
        const panel = run?.previousElementSibling;
        const items = [...section.querySelectorAll("ol > li")];
        return {
          pinned:
            run instanceof HTMLElement &&
            panel instanceof HTMLElement &&
            Math.abs(panel.getBoundingClientRect().top) < 1 &&
            run.getBoundingClientRect().top < panel.offsetHeight - 0.5,
          step:
            items.findIndex((item) => item.hasAttribute("aria-current")) + 1,
          canvases: section.querySelectorAll("canvas").length,
        };
      });
    let seen = await read();
    for (let notch = 0; notch < 400 && seen.step < 2; notch += 1) {
      await page.mouse.wheel(0, 30);
      await page.waitForTimeout(50);
      seen = await read();
      // Not one frame of the scene's work while the page moves.
      expect(seen.canvases, "no canvas while the page moves").toBe(0);
    }
    expect(seen.pinned, "the panel is pinned").toBe(true);
    expect(seen.step, "the captions follow the scroll").toBe(2);
    await expect(page.locator(PICTURE)).toBeAttached();
    expect((await scripts()).scene, "no 3D code while the page moves").toEqual(
      [],
    );

    // The hand rests: the scene takes the place of the picture, inside the
    // pin, where the scroll has come to. Not at the finished wardrobe.
    await expect(page.locator(`${SECTION} canvas`)).toBeAttached(SCENE_ARRIVES);
    await expect(page.locator(PICTURE)).toHaveCount(0, SCENE_ARRIVES);
    const rested = await read();
    expect(rested.pinned).toBe(true);
    expect(rested.step).toBeGreaterThanOrEqual(2);
    expect(rested.step).toBeLessThan(6);
  });
});

test.describe("wheeled past the section", () => {
  /*
   * Until session 76 the pin came with the scene's code, and the page grew
   * by three screens when it came; a visitor already past the section was
   * thrown back into it (session 72). Since session 77 the run is there
   * from the first paint, and only the timeline comes late.
   */
  test("keeps the window where it is when the timeline arrives late", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.mouse.move(720, 450);
    const height = await page.evaluate(
      () => document.documentElement.scrollHeight,
    );
    // The code of the timeline is asked for with the first scroll. A slow
    // network brings it when the visitor is long past the section: hold it
    // back until then.
    let bring: () => void = () => {};
    const past = new Promise<void>((resolve) => {
      bring = resolve;
    });
    await page.route("**/_next/static/chunks/**", async (route) => {
      await past;
      await route.continue();
    });

    // Fast past the end of the pin.
    const end = await page.evaluate(() => {
      const run = document.querySelector('[data-scene-run="desktop"]');
      if (!run) throw new Error("no run");
      return run.getBoundingClientRect().bottom + window.scrollY;
    });
    for (let notch = 0; notch < 60; notch += 1) {
      if ((await page.evaluate(() => window.scrollY)) > end) break;
      await page.mouse.wheel(0, 300);
      await page.waitForTimeout(20);
    }
    expect(await markedStep(page), "no timeline yet: the first step").toBe(1);
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight),
      "the page is as long as it was",
    ).toBe(height);
    const place = await page.evaluate(() => window.scrollY);
    expect(place).toBeGreaterThan(end);
    bring();

    // The timeline comes, stands at its end, and moves nothing else.
    await expect.poll(() => markedStep(page), SCENE_ARRIVES).toBe(6);
    expect(await page.evaluate(() => window.scrollY)).toBe(place);
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight),
    ).toBe(height);
  });
});

test.describe("the held panel", () => {
  /*
   * In a window of a fractional width (1264.67 px: 1920 px of screen at a
   * scale of 150 %, less the scrollbar) a box of ScrollTrigger's, 1265 px
   * wide, gave the page a horizontal scrollbar (session 76). The browser
   * holds the panel since session 77, and no script gives it a width. No
   * headless window has such a width, scripts/measure-width.mjs looks in
   * the installed Chrome; here the section is given one.
   */
  test("gets no width from a script, and is never wider than its section", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.locator(SECTION).scrollIntoViewIfNeeded();
    await expect(page.locator(`${SECTION} canvas`)).toBeAttached(SCENE_ARRIVES);

    const widths = await page.locator(SECTION).evaluate((section) => {
      section.style.width = "1000.4px";
      const run = section.querySelector<HTMLElement>(
        '[data-scene-run="desktop"]',
      );
      const panel = run?.previousElementSibling;
      return {
        given: panel instanceof HTMLElement ? panel.style.width : "none",
        panel: panel?.getBoundingClientRect().width ?? 0,
        run: run?.getBoundingClientRect().width ?? 0,
        section: section.getBoundingClientRect().width,
      };
    });
    expect(widths.given, "no width from a script").toBe("");
    expect(widths.panel).toBeLessThanOrEqual(widths.section);
    expect(widths.run).toBeLessThanOrEqual(widths.section);
    expect(widths.section).toBeCloseTo(1000.4, 1);
  });
});

test.describe("the skip link", () => {
  test("takes the keyboard past the animation to the projects", async ({
    page,
  }) => {
    await page.goto("/");
    const skip = page.getByRole("link", { name: "Animation überspringen" });
    await skip.focus();
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/#projekte$/);
    await expect(page.locator("#projekte")).toBeInViewport();
  });

  test("goes on past the hidden button of the last step", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Animation überspringen" }).focus();
    await page.keyboard.press("Tab");

    const inScene = await page.evaluate(
      (selector) => document.activeElement?.closest(selector) !== null,
      SECTION,
    );
    expect(inScene).toBe(false);
  });
});

test.describe("the still picture instead of the scene", () => {
  test("with reduced motion: picture and all captions, nothing pinned", async ({
    page,
  }) => {
    // A setting, not a failure: no warning on the console.
    const problems = watchConsole(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await showStill(page);
    expect(problems).toEqual([]);

    await expect(page.locator(`${SECTION} canvas`)).toHaveCount(0);
    await expect(page.locator(RUN)).toHaveCount(0);
    await expect(page.locator(STILL_IMAGE)).toHaveAttribute(
      "alt",
      de.HomePage.sceneStillAlt,
    );
    await expect(page.locator(`${SECTION} ol > li`)).toHaveCount(6);
    for (const item of await page.locator(`${SECTION} ol > li`).all()) {
      await expect(item).toBeVisible();
      await expect(item).not.toHaveAttribute("aria-current");
    }
    await expect(button(page)).toBeVisible();
    await expect(button(page)).toHaveAttribute("href", "/anfrage");
  });

  test("without WebGL: the same picture", async ({ page }) => {
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        type: string,
        ...rest: unknown[]
      ) {
        if (type.startsWith("webgl")) return null;
        return (
          getContext as (...args: unknown[]) => RenderingContext | null
        ).call(this, type, ...rest);
      } as typeof HTMLCanvasElement.prototype.getContext;
    });
    const problems = watchConsole(page);
    await page.goto("/");
    await showStill(page);

    await expect(page.locator(`${SECTION} canvas`)).toHaveCount(0);
    await expect(page.locator(RUN)).toHaveCount(0);
    await expect(page.locator(`${SECTION} ol > li`)).toHaveCount(6);
    await expect(button(page)).toBeVisible();
    // The warning tells whether WebGL 1 is there; three.js needs WebGL 2.
    expect(problems).toEqual([
      `${failureWarning("no-webgl2")} No WebGL at all.`,
    ]);
  });

  test("with reduced motion: says so on the console, but not as a warning", async ({
    page,
  }) => {
    const notes: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "info") notes.push(message.text());
    });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await showStill(page);

    await expect
      .poll(() => notes)
      .toContain(
        "[wardrobe-scene] reduced-motion: the still picture, as the system asks for less motion.",
      );
  });
});

/*
 * A browser that draws WebGL on the processor, BRIEF.md "Запасной вариант":
 * the scene would run at a few frames a second there and hold up the page
 * with each. It gets the still picture, as with reduced motion: by design,
 * so with a note on the console and no warning, and without the 3D code.
 * The headless browser of the tests is such a browser once it stops naming
 * a graphics card (support/test.ts).
 */
test.describe("the still picture where WebGL is drawn without a graphics card", () => {
  test.use({ graphicsCard: false });

  for (const { name, width, height } of SCREENS) {
    test(`picture and all captions, nothing pinned, no 3D code at ${name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const problems = watchConsole(page);
      const notes: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "info") notes.push(message.text());
      });
      const scripts = watchScripts(page);
      const textures = watchTextures(page);
      await page.goto("/");
      await showStill(page);

      await expectStill(page);
      await expect(button(page)).toHaveAttribute("href", "/anfrage");
      await expect
        .poll(() => notes)
        .toContain(
          "[wardrobe-scene] software-rendering: the still picture, as this browser draws WebGL without a graphics card.",
        );

      // On through the section to the projects: nothing holds the page.
      await page.mouse.move(width / 2, height / 2);
      await wheelOn(page, 20);
      await page.locator("#projekte").scrollIntoViewIfNeeded();
      await expect(page.locator("#projekte")).toBeInViewport();
      await expectStill(page);

      // A setting, not a failure; and nothing of the scene was fetched.
      expect(problems).toEqual([]);
      expect((await scripts()).scene).toEqual([]);
      expect(textures).toEqual([]);
    });
  }

  test("is decided once the visitor heads for the section, not before", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const notes: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "info") notes.push(message.text());
    });
    await page.goto("/");
    await page.waitForLoadState("load");
    await page.waitForTimeout(1000);

    // Nobody has scrolled: no WebGL context was asked for, the panel waits.
    expect(notes.filter((note) => note.includes("[wardrobe-scene]"))).toEqual(
      [],
    );
    await expect(page.locator(`${SECTION} [aria-current]`)).toHaveCount(1);
  });
});

/** Chrome on Android on a Pixel 7: touch, a screen of 2.625 pixels per CSS pixel. */
const PIXEL_7 = devices["Pixel 7"];
const ON_PIXEL_7 = {
  viewport: PIXEL_7.viewport,
  userAgent: PIXEL_7.userAgent,
  deviceScaleFactor: PIXEL_7.deviceScaleFactor,
  isMobile: true,
  hasTouch: true,
};
const FAILING_SCREENS = [
  {
    name: "a computer",
    use: { viewport: { width: 1440, height: 900 } },
    screens: 3,
  },
  { name: "a Pixel 7", use: ON_PIXEL_7, screens: 2.5 },
];

/** Waits for the wood, then scrolls halfway through the pin, to step 3. */
async function halfway(page: Page, screens: number, height: number) {
  await expect(page.locator(PICTURE)).toHaveCount(0, SCENE_ARRIVES);
  const start = await pinStart(page);
  await page.evaluate(
    (y) => window.scrollTo(0, y),
    start + 0.5 * screens * height,
  );
  await expect.poll(() => markedStep(page)).toBe(3);
  return start;
}

/** What the console has, without Chrome's notice about the preloaded photo. */
const ownProblems = (problems: string[]) =>
  problems.filter((problem) => !problem.includes(PRELOAD_NOTICE));

/*
 * The browser takes the WebGL context away, BRIEF.md "Запасной вариант"
 * (Maxon, session 37): the scene is built anew, lighter, and keeps its
 * place in the story, up to three times. The fourth loss brings the still
 * picture for good. A phone and a computer, both strong, so the first
 * scene is the full one.
 */
for (const { name, use, screens } of FAILING_SCREENS) {
  test.describe(`a lost WebGL context on ${name}`, () => {
    test.use(use);
    test.beforeEach(({ page }) => page.addInitScript(tellDevice, STRONG_PHONE));

    test("halfway through: the scene is built anew, lighter, at the same step", async ({
      page,
    }) => {
      const problems = watchConsole(page);
      await comeNear(page);
      const start = await halfway(page, screens, use.viewport.height);
      expect((await canvasOf(page)).antialias).toBe(true);

      await loseContext(page, { restore: true });

      await expectBuiltAnew(page);
      const lighter = await canvasOf(page);
      expect(lighter.antialias).toBe(false);
      expect(lighter.density).toBeLessThanOrEqual(1.5);
      // Still pinned at the same step, and it goes on from there.
      expect(await markedStep(page)).toBe(3);
      expect(Math.abs(await heldTop(page))).toBeLessThan(2);
      await page.evaluate(
        (y) => window.scrollTo(0, y),
        start + 0.98 * screens * use.viewport.height,
      );
      await expect.poll(() => markedStep(page)).toBe(6);
      await expect(button(page)).toBeVisible();
      expect(ownProblems(problems)).toEqual([
        rebuildWarning("context-lost", 1),
      ]);
    });

    /*
     * Lost while the scene is prepared, before it is ever shown: three
     * cannot filter the light or build a shader then and throws. That is
     * no failure of the scene: it is built anew, as halfway through. The
     * first two steps are those of the empty room, new in session 75.
     */
    for (const { wait, step } of [
      { wait: 1, step: "while the empty room is built" },
      { wait: 2, step: "after the frame of the empty room" },
      { wait: 3, step: "before the light is filtered" },
      { wait: 4, step: "while the light is filtered" },
      { wait: 5, step: "before the first frame" },
    ]) {
      test(`while the scene is prepared, ${step}: built anew, no failure`, async ({
        page,
      }) => {
        const problems = watchConsole(page);
        await page.addInitScript(loseContextAtWait, { wait, toldAfter: 300 });
        await page.goto("/");
        await page.locator(SECTION).scrollIntoViewIfNeeded();
        await expect(page.locator(`${SECTION} canvas`)).toBeAttached(
          SCENE_ARRIVES,
        );

        await expectBuiltAnew(page);
        await expect(page.locator(`${SECTION} canvas`)).toBeVisible();
        expect(ownProblems(problems)).toEqual([
          rebuildWarning("context-lost", 1),
        ]);
        // And it tells the story: pinned, the last step at the end.
        const start = await pinStart(page);
        await page.evaluate(
          (y) => window.scrollTo(0, y),
          start + 0.98 * screens * use.viewport.height,
        );
        await expect.poll(() => markedStep(page)).toBe(6);
      });
    }

    test("a context that does not come back: the picture, then a new scene", async ({
      page,
    }) => {
      const problems = watchConsole(page);
      await comeNear(page);
      await halfway(page, screens, use.viewport.height);

      await loseContext(page, { restore: false });

      // The picture of the finished wardrobe while the scene waits for its context.
      await expect(page.locator(PICTURE)).toHaveCount(1);
      await expectBuiltAnew(page);
      expect(await markedStep(page)).toBe(3);
      expect(ownProblems(problems)).toEqual([
        rebuildWarning("context-lost", 1),
      ]);
    });

    test("lost again and again: the picture in the panel's place after three new builds", async ({
      page,
    }) => {
      const problems = watchConsole(page);
      await comeNear(page);
      await halfway(page, screens, use.viewport.height);

      for (let rebuild = 1; rebuild <= 3; rebuild++) {
        await loseContext(page, { restore: true });
        await expectBuiltAnew(page);
      }
      await loseContext(page, { restore: true });

      await expectStill(page);
      await expect(
        page.locator(SECTION).getByRole("heading", { level: 2 }),
      ).toBeInViewport();
      // The warnings with the cause, and nothing from three or React.
      expect(ownProblems(problems)).toEqual([
        rebuildWarning("context-lost", 1),
        rebuildWarning("context-lost", 2),
        rebuildWarning("context-lost", 3),
        failureWarning("context-lost"),
      ]);
    });
  });

  test.describe(`the still picture when the scene does not load on ${name}`, () => {
    test.use(use);

    test("a texture does not load: the picture instead", async ({ page }) => {
      const problems = watchConsole(page);
      await page.route("**/textures/oak/normal-*.webp", (route) =>
        route.abort(),
      );
      await page.goto("/");
      await page.locator(SECTION).scrollIntoViewIfNeeded();

      await expectStill(page);
      expect(warned(problems, "scene-error")).toBe(true);
    });

    test("the 3D code does not load: the picture instead", async ({ page }) => {
      const problems = watchConsole(page);
      await page.goto("/");
      await page.waitForLoadState("load");
      // Every script from here on fails, the scene's chunk among them.
      await page.route("**/_next/static/chunks/**", (route) => route.abort());
      await page.locator(SECTION).scrollIntoViewIfNeeded();

      await expectStill(page);
      expect(warned(problems, "scene-error")).toBe(true);
    });
  });
}

test.describe("a renderer that gets no context", () => {
  test("is made anew, lighter: no smooth edges this time", async ({ page }) => {
    // WebGL 2 is there, but not with smooth edges, as on a phone short of memory.
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        type: string,
        options?: { antialias?: boolean },
      ) {
        if (type === "webgl2" && options?.antialias) return null;
        return (
          getContext as (...args: unknown[]) => RenderingContext | null
        ).call(this, type, options);
      } as typeof HTMLCanvasElement.prototype.getContext;
    });
    const problems = watchConsole(page);
    await comeNear(page);
    await expect(page.locator(PICTURE)).toHaveCount(0, SCENE_ARRIVES);

    expect((await canvasOf(page)).antialias).toBe(false);
    expect(ownProblems(problems)).toContain(rebuildWarning("no-context", 1));
    expect(warned(problems, "no-context")).toBe(false);
  });
});

test.describe("how much the scene asks of a phone", () => {
  test.use(ON_PIXEL_7);
  test.beforeEach(({ page }) => page.addInitScript(recordCanvasWidths));

  test("a weak phone starts with the light scene: no smoothing, 1.5 pixels per CSS pixel", async ({
    page,
  }) => {
    await page.addInitScript(tellDevice, WEAK_PHONE);
    const problems = watchConsole(page);
    const textures = watchTextures(page);
    await comeNear(page);
    await expect(page.locator(PICTURE)).toHaveCount(0, SCENE_ARRIVES);

    const canvas = await canvasOf(page);
    expect(canvas.antialias).toBe(false);
    expect(canvas.start).toBeCloseTo(1.5, 1);
    expect(asked(textures)).toEqual(woodSet("1k"));
    expect(ownProblems(problems)).toEqual([]);
  });

  test("a strong phone starts sharp: smooth edges, 2.5 pixels per CSS pixel on a screen of 2.6", async ({
    page,
  }) => {
    await page.addInitScript(tellDevice, STRONG_PHONE);
    const problems = watchConsole(page);
    const textures = watchTextures(page);
    await comeNear(page);
    await expect(page.locator(PICTURE)).toHaveCount(0, SCENE_ARRIVES);

    const canvas = await canvasOf(page);
    expect(canvas.antialias).toBe(true);
    // The 1K wood, as on every phone: the 2K files are for a computer.
    expect(asked(textures)).toEqual(woodSet("1k"));
    expect(textures.every(({ status }) => status === 200)).toBe(true);
    expect(canvas.start).toBeCloseTo(2.5, 1);
    // It may step down on a slow renderer, never up past where it started.
    expect(canvas.density).toBeLessThanOrEqual(canvas.start + 0.01);
    expect(ownProblems(problems)).toEqual([]);
  });
});

test.describe("the frame rate of the scene", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test.beforeEach(({ page }) => page.addInitScript(recordCanvasWidths));

  test("is measured and told to the console, not as a warning", async ({
    page,
  }) => {
    const notes = watchQualityNotes(page);
    const problems = watchConsole(page);
    await comeNear(page);
    await expect(page.locator(PICTURE)).toHaveCount(0, SCENE_ARRIVES);

    // The scene draws on its own for a moment once in view, then the scroll moves it.
    const start = await pinStart(page);
    for (let step = 1; step <= 10 && notes.length === 0; step++) {
      await page.evaluate(
        (y) => window.scrollTo(0, y),
        start + (step / 10) * 3 * 900,
      );
      await page.waitForTimeout(500);
    }
    await expect.poll(() => notes.length, SCENE_ARRIVES).toBeGreaterThan(0);

    for (const note of notes) expect(note).toMatch(QUALITY_NOTE);
    // Short of frames it steps down, never up past where it started.
    const canvas = await canvasOf(page);
    expect(canvas.density).toBeLessThanOrEqual(canvas.start + 0.01);
    expect(ownProblems(problems)).toEqual([]);
  });

  /*
   * While the scroll moves the pinned scene, it draws in every frame of
   * the page. It used to draw in every other one: the timeline asked for a
   * frame from GSAP's frame of the page, and fiber's loop, stopped after
   * each frame, started only with the next (session 71).
   */
  test("draws in every frame of the page while the scroll moves it", async ({
    page,
  }) => {
    await page.addInitScript(countFrames);
    await comeNear(page);
    await expect(page.locator(PICTURE)).toHaveCount(0, SCENE_ARRIVES);
    const start = await pinStart(page);
    await page.evaluate((y) => window.scrollTo(0, y), start + 0.1 * 3 * 900);
    await page.mouse.move(720, 450);

    // At rest, and no longer measuring itself, the scene draws nothing.
    await page.waitForTimeout(PROBE_OVER);
    await frameCounts(page, true);
    await page.waitForTimeout(500);
    const rest = await frameCounts(page, false);
    expect(rest.page).toBeGreaterThan(0);
    expect(rest.scene).toBe(0);

    // Under way first: the frame that starts a run of them comes one late.
    await wheelOn(page, 5);
    await frameCounts(page, true);
    await wheelOn(page, 40);
    const frames = await frameCounts(page, false);

    // A software renderer draws a few frames a second: some, not many.
    expect(frames.page - rest.page).toBeGreaterThan(4);
    // Half of them before the fix.
    expect(
      (frames.scene - rest.scene) / (frames.page - rest.page),
    ).toBeGreaterThanOrEqual(0.75);
  });

  /*
   * Not while its wood is still loading: the canvas is not shown yet, and
   * frames one after the other would be measured with the hitches of the
   * loading in them. Since session 75 the canvas draws no frame at all
   * until the wardrobe stands in the scene (frameloop "never" while it is
   * prepared, WardrobeScene.tsx): before that it drew as the timeline
   * asked, in every other frame of the page, each of them for nobody.
   */
  test("draws no frame before its wood is there, whatever the scroll does", async ({
    page,
  }) => {
    await page.addInitScript(countFrames);
    const notes = watchQualityNotes(page);
    const held: Route[] = [];
    let released = false;
    await page.route("**/textures/**", (route) => {
      if (released) return route.continue();
      held.push(route);
    });
    await comeNear(page);
    await expect.poll(() => held.length).toBeGreaterThan(0);
    await expect(page.locator(PICTURE)).toHaveCount(1);
    const start = await pinStart(page);
    await page.evaluate((y) => window.scrollTo(0, y), start + 0.1 * 3 * 900);
    await page.mouse.move(720, 450);

    await wheelOn(page, 5);
    await frameCounts(page, true);
    await wheelOn(page, 40);
    const frames = await frameCounts(page, false);

    expect(frames.page).toBeGreaterThan(4);
    expect(frames.scene).toBe(0);
    expect(notes).toEqual([]);
    await expect(page.locator(PICTURE)).toHaveCount(1);

    // The wood comes: the scene takes the place of the picture.
    released = true;
    for (const route of held) await route.continue();
    await expect(page.locator(PICTURE)).toHaveCount(0, SCENE_ARRIVES);
  });

  /*
   * The frame meter wants frames of the scene one after the other
   * (quality.ts), so with a frame in every other frame of the page it
   * measured nothing during the scroll: the scene stepped down only by its
   * first measure. Here the renderer is slow (software), the first measure
   * has taken one step down, and the scroll brings the next word.
   */
  test("goes on measuring while the scroll moves it", async ({ page }) => {
    const notes = watchQualityNotes(page);
    const problems = watchConsole(page);
    await comeNear(page);
    await expect(page.locator(PICTURE)).toHaveCount(0, SCENE_ARRIVES);
    // The first measure, on the canvas that was not shown yet.
    await expect.poll(() => notes.length, SCENE_ARRIVES).toBeGreaterThan(0);
    // In view, half a screen before the pin: nothing moves the scene, and
    // what it may draw on its own to measure itself is over after this.
    const start = await pinStart(page);
    await page.evaluate((y) => window.scrollTo(0, y), start - 450);
    await page.mouse.move(720, 450);
    await page.waitForTimeout(PROBE_OVER);
    const before = notes.length;
    // What this test stands on: the slow renderer has taken a step down and
    // has yet to measure it. A scene that has settled measures no more.
    expect(
      notes[before - 1],
      "a slow renderer, one step down and not settled yet",
    ).toContain("one step lighter");

    // Into the pin, 300 px a second. A slow renderer takes about two
    // seconds of frames for a measure.
    const late = Date.now() + 20_000;
    await wheelOn(page, 200, () => notes.length > before || Date.now() > late);

    expect(notes.length).toBeGreaterThan(before);
    for (const note of notes) expect(note).toMatch(QUALITY_NOTE);
    expect(ownProblems(problems)).toEqual([]);
  });
});

/**
 * How much of the canvas the oak takes, across and up (1 is all of it), and
 * whether it keeps off the edges of the canvas: from a screenshot, by the
 * warm colour of the wood. Papier, the wall (Moos), the floor (Linie), the
 * shadows, the metal and the green button are not warm.
 */
async function oakOf(page: Page) {
  const shot = await page.locator(`${SECTION} canvas`).screenshot();
  return page.evaluate(async (png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const board = document.createElement("canvas");
    board.width = image.width;
    board.height = image.height;
    const context = board.getContext("2d");
    if (!context) throw new Error("no 2D canvas");
    context.drawImage(image, 0, 0);
    const { data, width, height } = context.getImageData(
      0,
      0,
      board.width,
      board.height,
    );
    let [left, right, top, bottom] = [width, -1, height, -1];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const at = (y * width + x) * 4;
        const [red, green, blue] = [data[at], data[at + 1], data[at + 2]];
        if (red - blue > 40 && red > 80 && red >= green) {
          left = Math.min(left, x);
          right = Math.max(right, x);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
        }
      }
    }
    return {
      across: (right - left + 1) / width,
      up: (bottom - top + 1) / height,
      inside: left > 0 && top > 0 && right < width - 1 && bottom < height - 1,
    };
  }, shot.toString("base64"));
}

/*
 * On a phone the scene stays on screen above one caption and takes most of
 * the height, and the finished wardrobe fills it: most of its width on a
 * tall scene, most of its height on a low one (Maxon, session 37). Pixel 7
 * and the widths 360 to 430 at 640 and 900 high.
 */
const PHONES = [
  { name: "a Pixel 7", use: ON_PIXEL_7 },
  ...[360, 393, 412, 430].flatMap((width) =>
    [640, 900].map((height) => ({
      name: `${width} x ${height}`,
      use: {
        viewport: { width, height },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      },
    })),
  ),
];

for (const { name, use } of PHONES) {
  test.describe(`the wardrobe on ${name}`, () => {
    test.use(use);

    test("fills most of a scene that takes most of the screen", async ({
      page,
    }) => {
      await comeNear(page);
      await expect(page.locator(PICTURE)).toHaveCount(0, SCENE_ARRIVES);
      const start = await pinStart(page);
      const screen = use.viewport;
      await page.evaluate(
        (y) => window.scrollTo(0, y),
        start + 0.98 * 2.5 * screen.height,
      );
      await expect.poll(() => markedStep(page)).toBe(6);

      const box = await page.locator(`${SECTION} canvas`).boundingBox();
      if (!box) throw new Error("the scene has no canvas");
      expect(box.height / screen.height).toBeGreaterThanOrEqual(0.5);
      expect(box.width / screen.width).toBeGreaterThanOrEqual(0.88);

      // The scrub and the camera settle over a few frames.
      if (box.width / box.height <= 0.75) {
        await expect
          .poll(async () => (await oakOf(page)).across, SCENE_ARRIVES)
          .toBeGreaterThanOrEqual(0.7);
      } else {
        await expect
          .poll(async () => (await oakOf(page)).up, SCENE_ARRIVES)
          .toBeGreaterThanOrEqual(0.85);
      }
      expect((await oakOf(page)).inside).toBe(true);
    });
  });
}

test.describe("captions on a low screen", () => {
  test("1280 x 720: the text of the current step only, the others by their name", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await comeNear(page);
    const start = await pinStart(page);

    // Scroll progress and the step it marks, BRIEF.md "Раскадровка".
    for (const [progress, marked] of [
      [0.02, 1],
      [0.48, 3],
      [0.98, 6],
    ]) {
      await page.evaluate(
        (y) => window.scrollTo(0, y),
        start + progress * 3 * 720,
      );
      // The scrub catches up with the scroll over a few frames.
      await expect.poll(() => markedStep(page)).toBe(marked);
      await expect
        .poll(() => shownTexts(page))
        .toEqual([1, 2, 3, 4, 5, 6].map((step) => step === marked));
      // Heading, every name and the current text on screen.
      await expect(
        page.locator(SECTION).getByRole("heading", { level: 2 }),
      ).toBeInViewport({ ratio: 1 });
      for (const item of await page.locator(`${SECTION} ol > li`).all()) {
        await expect(item).toBeInViewport({ ratio: 1 });
      }
    }
    // The other texts stay there for screen readers.
    await expect(page.locator(`${SECTION} ol`)).toContainText(
      "Jedes Teil wird",
    );
  });

  /*
   * Fedor's window (session 80, decision 16). At the size of an h2 the
   * heading in Big Shoulders took three lines of this narrow column and
   * pushed the current caption, the button and the scale under the scene
   * out of the window (the caption of step 6 by 116 px). scene-title keeps
   * the heading in two lines and the whole panel in the window.
   */
  test.describe("1265 x 667 at 150 %", () => {
    test.use({
      viewport: { width: 1265, height: 667 },
      deviceScaleFactor: 1.5,
    });

    test("the heading in two lines, every name, the current text, the scale and the button in the window", async ({
      page,
    }) => {
      await comeNear(page);
      const start = await pinStart(page);
      const heading = page.locator(SECTION).getByRole("heading", { level: 2 });

      for (const [progress, marked] of [
        [0.02, 1],
        [0.48, 3],
        [0.98, 6],
      ]) {
        await page.evaluate(
          (y) => window.scrollTo(0, y),
          start + progress * 3 * 667,
        );
        await expect.poll(() => markedStep(page)).toBe(marked);
        await expect(heading).toBeInViewport({ ratio: 1 });
        expect(
          await heading.evaluate(
            (element) =>
              new Set(
                [...element.querySelectorAll(".word")].map((word) =>
                  Math.round(word.getBoundingClientRect().top),
                ),
              ).size,
          ),
        ).toBe(2);
        for (const item of await page.locator(`${SECTION} ol > li`).all()) {
          await expect(item).toBeInViewport({ ratio: 1 });
        }
        await expect(page.locator(`${SECTION} .scene-scale`)).toBeInViewport({
          ratio: 1,
        });
      }
      await expect(button(page)).toBeInViewport({ ratio: 1 });
      // Big Shoulders in capitals, as every large heading.
      expect(
        await heading.evaluate((element) => {
          const style = getComputedStyle(element);
          return [style.textTransform, style.fontWeight];
        }),
      ).toEqual(["uppercase", "800"]);
      expect(
        await heading.evaluate(
          (element) => getComputedStyle(element).fontFamily,
        ),
      ).toContain("Big Shoulders");
    });
  });

  test("1440 x 900: every text", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await comeNear(page);

    expect(await shownTexts(page)).toEqual(Array(6).fill(true));
  });
});

/*
 * The six windows of decision 17 (session 81): the whole panel in the
 * window at every step — the heading, the name of every step, the current
 * text, the scale under the scene and, with the finished wardrobe, the
 * button. Until session 81 the last caption was cut by 15 px at 1536 x 864
 * (a 1920 x 1080 screen at 125 %): the panel needs about 880 px for every
 * text, and below 900 px it shows the current text only (low-screen).
 */
const PANEL_WINDOWS = [
  { width: 1536, height: 864, scale: 1.25, every: false },
  { width: 1265, height: 667, scale: 1.5, every: false },
  { width: 1280, height: 720, scale: 1, every: false },
  { width: 1366, height: 768, scale: 1, every: false },
  { width: 1440, height: 900, scale: 1, every: true },
  { width: 1920, height: 1080, scale: 1, every: true },
] as const;

for (const { width, height, scale, every } of PANEL_WINDOWS) {
  test.describe(`the whole panel at ${width} x ${height}`, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: scale });

    test("the heading, every name, the current text, the scale and the button in the window", async ({
      page,
    }) => {
      await comeNear(page);
      const start = await pinStart(page);
      const heading = page.locator(SECTION).getByRole("heading", { level: 2 });

      for (const [progress, marked] of [
        [0.02, 1],
        [0.25, 2],
        [0.48, 3],
        [0.65, 4],
        [0.82, 5],
        [0.98, 6],
      ]) {
        await page.evaluate(
          (y) => window.scrollTo(0, y),
          start + progress * 3 * height,
        );
        await expect.poll(() => markedStep(page)).toBe(marked);
        await expect
          .poll(() => shownTexts(page))
          .toEqual([1, 2, 3, 4, 5, 6].map((step) => every || step === marked));
        await expect(heading).toBeInViewport({ ratio: 1 });
        for (const item of await page.locator(`${SECTION} ol > li`).all()) {
          await expect(item).toBeInViewport({ ratio: 1 });
        }
        await expect(page.locator(`${SECTION} .scene-scale`)).toBeInViewport({
          ratio: 1,
        });
      }
      await expect(button(page)).toBeInViewport({ ratio: 1 });
    });
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  /** The still picture comes from <noscript>, with a heading id of its own. */
  const STILL = 'section[aria-labelledby="szene-titel-bild"]';

  test("shows the picture, all captions and the button instead of the panel", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.locator(SECTION)).toBeHidden();
    const still = page.locator(STILL);
    await expect(still).toBeVisible();
    await expect(
      still.getByRole("heading", { name: "Vom Brett zum Schrank" }),
    ).toBeVisible();
    await expect(
      still.locator("[data-scene-picture] img >> visible=true"),
    ).toHaveAttribute("alt", de.HomePage.sceneStillAlt);
    await expect(still.locator("ol > li")).toHaveCount(6);
    for (const item of await still.locator("ol > li").all()) {
      await expect(item).toBeVisible();
    }
    const request = still.getByRole("link", { name: "Projekt anfragen" });
    await expect(request).toBeVisible();
    await expect(request).toHaveAttribute("href", "/anfrage");
    await expect(page.locator("canvas")).toHaveCount(0);
  });

  test("skips the picture with the keyboard", async ({ page }) => {
    await page.goto("/");
    const skip = page
      .locator(STILL)
      .getByRole("link", { name: "Animation überspringen" });
    await skip.focus();
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/#projekte$/);
    await expect(page.locator("#projekte")).toBeInViewport();
  });
});

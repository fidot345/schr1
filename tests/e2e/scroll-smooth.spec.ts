import { expect, type Page, test } from "./support/test";

/*
 * The smoothness of the scroll (session 74). What made the site jerk, and
 * what could make it jerk again:
 *
 * - a script that moves the page (Lenis, until session 77: decision 12),
 *   a frame loop that runs at rest, or scroll listeners that pile up after
 *   a few pages (each page transition would add work to every frame);
 * - frames the page itself misses while the home page scrolls.
 *
 * - hover under a mouse at rest while the wheel glides the page: the
 *   browser asks again what lies under the mouse, and every link that
 *   slides past costs frames. A clear sheet keeps the moving content out of
 *   the mouse's reach while the page glides (src/lib/glide.ts; gone in
 *   session 78, back in session 79 by decision 14).
 *
 * And what the sheet must not cost: nothing but the sheet lies over the
 * content, and only while the wheel carries the page; a click right after
 * the wheel reaches its link (the sheet of session 77 took that press: it
 * came with the notch, now it comes once the page glides); hover follows
 * the mouse once the page stands.
 *
 * The frames on the display need a real window and the graphics card:
 * scripts/measure-scroll.mjs measures them. Here the browser is headless,
 * so the last test counts the page's own frames, with room for the noise
 * of the machine.
 */

test.describe.configure({ mode: "serial" });

/** What a page keeps running for its scroll. */
type Machines = {
  /** Wheel listeners that may cancel the wheel: a script that scrolls. */
  smoothScrolls: number;
  /** Listeners for "scroll". */
  scrollListeners: number;
  /** Observers that watch something. */
  observers: number;
  /** Callbacks of requestAnimationFrame in one frame, at rest. */
  frameLoops: number;
};

declare global {
  interface Window {
    scrollMachines?: () => Machines;
    frameTimes?: number[];
  }
}

/** For addInitScript: counts what is added and taken away again. */
function countMachines() {
  const live = { wheel: new Set<string>(), scroll: new Set<string>() };
  let observers = 0;
  const ids = new WeakMap<object, number>();
  let lastId = 0;
  const id = (thing: object) => {
    if (!ids.has(thing)) ids.set(thing, ++lastId);
    return ids.get(thing);
  };
  const key = (
    target: object,
    listener: object,
    options?: boolean | AddEventListenerOptions | EventListenerOptions,
  ) =>
    `${id(target)}:${id(listener)}:${
      typeof options === "object" ? Boolean(options.capture) : Boolean(options)
    }`;

  const add = EventTarget.prototype.addEventListener;
  const remove = EventTarget.prototype.removeEventListener;
  EventTarget.prototype.addEventListener = function (
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ) {
    if (listener) {
      const cancels = typeof options === "object" && options.passive === false;
      if (type === "wheel" && cancels) {
        live.wheel.add(key(this, listener, options));
      }
      if (type === "scroll") live.scroll.add(key(this, listener, options));
    }
    return add.call(this, type, listener, options);
  };
  EventTarget.prototype.removeEventListener = function (
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions,
  ) {
    if (listener && (type === "wheel" || type === "scroll")) {
      live[type].delete(key(this, listener, options));
    }
    return remove.call(this, type, listener, options);
  };

  const watching = new WeakSet<object>();
  for (const name of [
    "IntersectionObserver",
    "MutationObserver",
    "ResizeObserver",
  ] as const) {
    const prototype = window[name].prototype as {
      observe: (...rest: unknown[]) => void;
      disconnect: () => void;
    };
    const { observe, disconnect } = prototype;
    prototype.observe = function (...rest: unknown[]) {
      if (!watching.has(this)) {
        watching.add(this);
        observers += 1;
      }
      return observe.apply(this, rest);
    };
    prototype.disconnect = function () {
      if (watching.delete(this)) observers -= 1;
      return disconnect.call(this);
    };
  }

  let calls = 0;
  const perFrame: number[] = [];
  const frameTimes: number[] = [];
  const request = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) =>
    request((time) => {
      calls += 1;
      callback(time);
    });
  request(function tick(time) {
    perFrame.push(calls);
    calls = 0;
    frameTimes.push(time);
    if (perFrame.length > 600) perFrame.shift();
    request(tick);
  });

  window.frameTimes = frameTimes;
  window.scrollMachines = () => {
    const last = perFrame.slice(-30).sort((a, b) => a - b);
    return {
      smoothScrolls: live.wheel.size,
      scrollListeners: live.scroll.size,
      observers,
      // The median of the last 30 frames: one late timer does not count.
      frameLoops: last[Math.floor(last.length / 2)] ?? 0,
    };
  };
}

/** The machines of the page once it has come to rest. */
async function machinesAtRest(page: Page): Promise<Machines> {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1500);
  const machines = await page.evaluate(() => window.scrollMachines?.());
  if (!machines) throw new Error("the page was opened without countMachines");
  return machines;
}

test("no script scrolls the page and no frame loop runs at rest, also after five pages", async ({
  page,
}) => {
  await page.addInitScript(countMachines);
  await page.goto("/");
  const fresh = await machinesAtRest(page);
  expect(fresh.smoothScrolls).toBe(0);
  expect(fresh.frameLoops).toBe(0);

  // The pages are in the menu at every width (decision 15, session 79).
  const menuNav = async () => {
    await page
      .getByRole("banner")
      .getByRole("button", { name: "Menü", exact: true })
      .click();
    return page
      .getByRole("dialog", { name: "Menü" })
      .getByRole("navigation", { name: "Hauptmenü" });
  };
  for (const [name, path] of [
    ["Leistungen", "/leistungen"],
    ["Referenzen", "/referenzen"],
    ["Über uns", "/ueber-uns"],
    ["Kontakt", "/kontakt"],
  ] as const) {
    const nav = await menuNav();
    await nav.getByRole("link", { name, exact: true }).click();
    await page.waitForURL(`**${path}`);
    const there = await machinesAtRest(page);
    expect(there.smoothScrolls, path).toBe(0);
    expect(there.frameLoops, path).toBe(0);
  }

  // Back to the home page through the router, the fifth transition.
  await page.getByRole("banner").locator('a[href="/"]').first().click();
  await page.waitForURL((url) => url.pathname === "/");
  expect(await machinesAtRest(page)).toEqual(fresh);
});

/** Where the mouse stands: the middle of the window. */
const middleOf = (page: Page) => {
  const { width, height } = page.viewportSize() ?? { width: 1280, height: 720 };
  return { x: Math.round(width / 2), y: Math.round(height / 2) };
};

/**
 * Brings a link of <main> under the mouse that stays under it while the
 * page moves by one notch of the wheel, and returns its address and the
 * mouse's place over it (the cards of /referenzen stand in two columns,
 * none under the middle of the window).
 */
async function linkUnderMouse(page: Page, notch: number) {
  const mouse = middleOf(page);
  const found = await page.evaluate(
    ({ y, notch }) => {
      const links = [
        ...document.querySelectorAll<HTMLAnchorElement>("main a[href]"),
      ];
      const margin = 24;
      for (const link of links) {
        const box = link.getBoundingClientRect();
        if (box.width === 0) continue;
        if (box.height < notch + 2 * margin) continue;
        // Its top goes just above the mouse; after the notch its bottom
        // is still below it.
        window.scrollBy(0, box.top - (y - margin));
        return {
          href: link.getAttribute("href"),
          x: Math.round(box.left + box.width / 2),
        };
      }
      return null;
    },
    { y: mouse.y, notch },
  );
  expect(found, "a link tall enough to stay under the mouse").not.toBeNull();
  return {
    href: found?.href ?? null,
    mouse: { ...mouse, x: found?.x ?? mouse.x },
  };
}

/** The address of the link of <main> under a point, null when none. */
const linkAt = (page: Page, point: { x: number; y: number }) =>
  page.evaluate(
    ({ x, y }) =>
      document
        .elementFromPoint(x, y)
        ?.closest("main a[href]")
        ?.getAttribute("href") ?? null,
    point,
  );

/** How long the sheet may stay after the last scroll: STILL and two frames. */
const SHEET_AFTER_SCROLL = 150 + 2 * 17;

test("nothing but the sheet lies over the content, and only while the wheel carries the page", async ({
  page,
}) => {
  // The clear sheet of src/lib/glide.ts (decision 14) is the one thing
  // that may lie over main and the footer, and only while the wheel
  // carries the page; at rest nothing does. The older hold that took
  // pointer-events from main is gone for good (session 77).
  await page.goto("/referenzen");
  await page.waitForLoadState("networkidle");
  const mouse = middleOf(page);
  await page.mouse.move(mouse.x, mouse.y);
  await page.waitForTimeout(400);

  // Every frame from the first notch until well after the page stands.
  type Frame = { at: number; under: string; sheet: boolean };
  const watched = page.evaluate(
    ({ x, y }) =>
      new Promise<{ frames: Frame[]; scrolls: number[]; lost: string[] }>(
        (resolve) => {
          const frames: Frame[] = [];
          const scrolls: number[] = [];
          const lost: string[] = [];
          addEventListener("scroll", () => scrolls.push(performance.now()), {
            passive: true,
          });
          const start = performance.now();
          const look = (at: number) => {
            const under = document.elementFromPoint(x, y);
            frames.push({
              at,
              under: under?.closest("main, footer")
                ? "content"
                : under
                  ? under.tagName.toLowerCase()
                  : "nothing",
              sheet: document.documentElement.hasAttribute("data-gliding"),
            });
            for (const part of document.querySelectorAll("main, footer")) {
              if (getComputedStyle(part).pointerEvents === "none") {
                lost.push(`${part.tagName.toLowerCase()} without the mouse`);
              }
            }
            if (performance.now() - start < 1500) requestAnimationFrame(look);
            else resolve({ frames, scrolls, lost });
          };
          requestAnimationFrame(look);
        },
      ),
    mouse,
  );
  for (let notch = 0; notch < 4; notch += 1) {
    await page.mouse.wheel(0, 150);
    await page.waitForTimeout(60);
  }
  const { frames, scrolls, lost } = await watched;
  expect(frames.length, "frames watched").toBeGreaterThan(30);
  expect(lost, "main or the footer out of the mouse's reach").toEqual([]);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(300);

  const over = frames.filter((frame) => frame.under !== "content");
  // What lay over the content was the sheet (<body>'s ::after), nothing else.
  expect(
    over.filter((frame) => frame.under !== "body" || !frame.sheet),
    "something other than the sheet over the content",
  ).toEqual([]);
  // And only while the wheel carried the page: from its first scroll until
  // it stood.
  const late = over.filter((frame) => {
    const before = scrolls.filter((at) => at <= frame.at);
    const last = before.at(-1);
    return last === undefined || frame.at - last > SHEET_AFTER_SCROLL;
  });
  expect(late, "the sheet while the page stood").toEqual([]);
  // At rest nothing lies over the page.
  const rest = frames.at(-1);
  expect(rest?.under, "under the mouse at rest").toBe("content");
  expect(rest?.sheet, "the sheet at rest").toBe(false);
});

test("the sheet keeps the content out of the mouse's reach while the wheel carries the page", async ({
  page,
}) => {
  // A series of notches: headless Chromium carries out each at once, the
  // second one moves the page in a later frame, as a glide does.
  await page.goto("/referenzen");
  await page.waitForLoadState("networkidle");
  const mouse = middleOf(page);
  await page.mouse.move(mouse.x, mouse.y);
  await page.waitForTimeout(400);
  const sheet = () =>
    page.evaluate(() => document.documentElement.hasAttribute("data-gliding"));
  const sheetSoon = () =>
    page.waitForFunction(
      () => document.documentElement.hasAttribute("data-gliding"),
      null,
      { polling: "raf", timeout: 2000 },
    );
  const series = async () => {
    for (let notch = 0; notch < 3; notch += 1) {
      await page.mouse.wheel(0, 120);
      await page.waitForTimeout(50);
    }
  };
  expect(await sheet()).toBe(false);

  const watching = sheetSoon();
  await series();
  await watching;
  expect(
    await page.evaluate(
      ({ x, y }) =>
        document.elementFromPoint(x, y)?.closest("main, footer") === null,
      mouse,
    ),
    "the mouse meets the sheet, not the content",
  ).toBe(true);

  // A real move of the mouse lifts it at once.
  await page.mouse.move(mouse.x + 3, mouse.y);
  expect(await sheet()).toBe(false);

  // And the page coming to rest does, without the mouse.
  await page.waitForTimeout(400);
  const again = sheetSoon();
  await series();
  await again;
  await expect.poll(sheet, { timeout: 2000 }).toBe(false);
});

test("a click right after the wheel goes to the link under the mouse", async ({
  page,
}) => {
  await page.goto("/referenzen");
  await page.waitForLoadState("networkidle");
  const NOTCH = 100;
  const { href, mouse } = await linkUnderMouse(page, NOTCH);
  await page.mouse.move(mouse.x, mouse.y);
  await page.waitForTimeout(600);
  expect(await linkAt(page, mouse), "the link lies under the mouse").toBe(href);

  // Where the press lands: on the link itself, not on something over it.
  await page.evaluate(() => {
    window.addEventListener(
      "pointerdown",
      (event) => {
        const target = event.target instanceof Element ? event.target : null;
        document.documentElement.dataset.pressLanded =
          target?.closest("main a[href]")?.getAttribute("href") ?? "elsewhere";
      },
      { capture: true, once: true },
    );
  });

  // The press in the same moment as the notch, while the page moves.
  await page.mouse.wheel(0, NOTCH);
  await page.mouse.down();
  await page.mouse.up();
  const landed = await page.evaluate(
    () => document.documentElement.dataset.pressLanded,
  );
  expect(landed, "the press landed on the link").toBe(href);
  await page.waitForURL(`**${href}`);
});

test("hover follows the mouse after the wheel and sticks nowhere", async ({
  page,
}) => {
  await page.goto("/referenzen");
  await page.waitForLoadState("networkidle");
  const { href, mouse } = await linkUnderMouse(page, 100);
  await page.mouse.move(mouse.x, mouse.y);
  const hovered = () =>
    page.evaluate(() =>
      [...document.querySelectorAll("main a[href]:hover")].map((link) =>
        link.getAttribute("href"),
      ),
    );
  await expect.poll(hovered, { timeout: 2000 }).toEqual([href]);

  // The wheel takes the link far away from under the mouse.
  for (let notch = 0; notch < 6; notch += 1) {
    await page.mouse.wheel(0, 200);
    await page.waitForTimeout(40);
  }
  await page.waitForTimeout(400);
  expect(await linkAt(page, mouse), "the link went away").not.toBe(href);

  // Once the page stands, the link that went away is hovered no more,
  // and what lies under the resting mouse is: the browser asks again after
  // the scroll, nothing holds it back.
  const resting = await linkAt(page, mouse);
  await expect
    .poll(hovered, { timeout: 2000 })
    .toEqual(resting ? [resting] : []);

  // And after a small move of the mouse, as a hand always makes.
  await page.mouse.move(mouse.x + 2, mouse.y);
  const under = await linkAt(page, { x: mouse.x + 2, y: mouse.y });
  await expect.poll(hovered, { timeout: 2000 }).toEqual(under ? [under] : []);
});

test("the home page scrolls without missing its frames", async ({ page }) => {
  // With room for the noise of the machine: the best of three passes
  // counts, a frame is missed from one and a half intervals on, and four
  // frames in five have to be on time. A second frame loop, a listener
  // that reads the layout on every scroll or a long task fail all three.
  const ON_TIME = 0.8;
  const LONGEST = 250;
  let best = { onTime: 0, longest: Number.POSITIVE_INFINITY };
  const good = (pass: typeof best) =>
    pass.onTime > ON_TIME && pass.longest < LONGEST;

  await page.addInitScript(countMachines);
  for (let pass = 0; pass < 3 && !good(best); pass += 1) {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1000);
    await page.mouse.move(640, 360);

    const from = await page.evaluate(() => window.frameTimes?.length ?? 0);
    // The wheel in bursts, like a person: down the first screens.
    for (let burst = 0; burst < 6; burst += 1) {
      for (let notch = 0; notch < 4; notch += 1) {
        await page.mouse.wheel(0, 100);
        await page.waitForTimeout(25);
      }
      await page.waitForTimeout(350);
    }
    const result = await page.evaluate((start) => {
      const times = (window.frameTimes ?? []).slice(start);
      const gaps = times.slice(1).map((time, index) => time - times[index]);
      const sorted = [...gaps].sort((a, b) => a - b);
      const interval = sorted[Math.floor(sorted.length / 2)] ?? 0;
      const late = gaps.filter((gap) => gap > interval * 1.5).length;
      return {
        frames: gaps.length,
        onTime: gaps.length ? 1 - late / gaps.length : 0,
        longest: sorted.at(-1) ?? 0,
        scrolled: window.scrollY,
      };
    }, from);
    expect(result.frames, "frames while the page scrolled").toBeGreaterThan(60);
    expect(result.scrolled, "the page moved").toBeGreaterThan(1000);
    if (good(result) || result.onTime > best.onTime) best = result;
  }

  expect(best.onTime, "share of the page's frames on time").toBeGreaterThan(
    ON_TIME,
  );
  expect(best.longest, "the longest frame, ms").toBeLessThan(LONGEST);
});

test("the 3D scene keeps no frame loop once it is out of the window", async ({
  page,
}) => {
  // Its counter of the page's frames ran as long as the scene was on the
  // page and woke it 60 times a second for nothing (docs/review-s76.md,
  // П6); since session 77 only while the scene is in the window.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(countMachines);
  await page.goto("/");
  const scene = page.locator('section[aria-labelledby="szene-titel"]');
  await scene.scrollIntoViewIfNeeded();
  await expect(scene.locator("canvas")).toBeAttached({ timeout: 20_000 });
  await expect(scene.locator("[data-scene-picture]")).toHaveCount(0, {
    timeout: 20_000,
  });

  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  );
  await expect(scene.locator("canvas")).toBeAttached();
  // The timeline catches up with the jump for a second (scrub) and the
  // scene draws until it has; then nothing of the scene runs.
  await page.waitForTimeout(2000);
  const away = await machinesAtRest(page);
  // ScrollTrigger keeps one empty loop of its own while it is there (its
  // fix for a bug of Chrome's scroll events, _rafBugFix in gsap); the
  // scene adds none.
  expect(away.frameLoops).toBe(1);
});

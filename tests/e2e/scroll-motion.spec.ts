import { expect, type Page, test } from "./support/test";

/*
 * Motion on a page, AGENTS.md rule 13: the first screen appears as the
 * page opens, the blocks below once as they come into the window
 * (src/lib/reveal.ts) and then stay as they are. A block fades in and
 * rises; the lines of a section's heading rise from behind their mask; a
 * photograph opens from below, its frame cutting it (the look of session
 * 75). Every block is seen in the end and never fades again,
 * with reduced motion nothing moves, without JavaScript every block
 * stands, the layout never shifts, and in a form the focus and the errors
 * are never faded.
 */

/** Next draws a 404 in the browser: without JavaScript its page is empty. */
const NOT_FOUND = "/seite-gibt-es-nicht";

const MOTION_PAGES = [
  "/",
  "/leistungen",
  "/leistungen/kuechen",
  "/referenzen",
  "/referenzen/wohnkueche-in-eiche",
  "/ueber-uns",
  "/en/about",
  "/anfrage",
  "/en/request",
  "/anfrage/danke",
  "/kontakt",
  "/karriere",
  "/karriere/monteur",
  "/karriere/danke",
  "/impressum",
  "/datenschutz",
  NOT_FOUND,
] as const;

/** --motion-enter-opacity and --motion-shift, 24px. */
const ENTER = { opacity: 0.2, shift: 24 };

/**
 * How far a block may stand off its place at rest: not at all. Since
 * session 78 nothing drifts as a block; only the layer of a photo inside
 * its frame does (Photo drift, decision 13).
 */
const PARALLAX = 0;

/** --motion-shift, 24px: where a block waits and appears from. */
const SHIFT = 24;

/**
 * A block has appeared for good this long after it came into the window:
 * --motion-duration (600 ms) after the longest wait of a row (three times
 * --motion-delay, 240 ms).
 */
const AT_REST = 1000;

/**
 * The lines of a heading and a photograph take longer, AGENTS.md rule 13:
 * a line --motion-rise (900 ms) and each next one --motion-line-delay
 * later, a photo --motion-open (1100 ms) and its picture a third longer
 * to settle. All of it stands within two seconds.
 */
const SETTLED = 2000;

/** The parts of a heading or a photo that move inside it, in its place. */
const PARTS = ".word > span, .photo-clip, .photo-inner, [data-follows]";

/** A block that fades in and rises as a whole, as it waits. */
const BLOCK_WAITING =
  '[data-motion="reveal"][data-motion-state="waiting"], [data-motion="stagger"] > [data-motion-state="waiting"], [data-motion="each"] > [data-motion-state="waiting"]';

/** The motions that follow the clock as the page opens, not the scroll. */
const isEnter = ({ motion }: Block) => motion.startsWith("enter");

/** The motions of a block that appears as it comes into the window. */
const appears = ({ motion }: Block) =>
  motion !== "parallax" && !motion.startsWith("enter");

type Block = {
  motion: string;
  top: number;
  bottom: number;
  opacity: number;
  /** The vertical part of `translate`, in px; 0 for "none". */
  shift: number;
  /** The animations of the motion on the block and inside it. */
  animations: number;
  /** data-motion-state, set by the script while a block waits or appears. */
  state: string | null;
  /**
   * A heading that appears line by line and a photo that opens stand in
   * their place themselves; their parts move: the words of the lines, the
   * two layers of the photo, what stands under it. How many there are.
   */
  parts: number;
  /** How many of them are out of their place or not seen in full now. */
  hiddenParts: number;
};

/**
 * The moving things of the page, in order: a block that moves itself, or
 * each child of one whose children move. What is not shown (the steps of a
 * form still to come) is left out.
 */
function readBlocks(page: Page): Promise<Block[]> {
  return page.evaluate(
    (partsOf) =>
      [...document.querySelectorAll<HTMLElement>("[data-motion]")]
        .flatMap((element) => {
          const motion = element.dataset.motion ?? "";
          return ["enter-stagger", "stagger", "each"].includes(motion)
            ? [...element.children].map((child) => ({
                element: child as HTMLElement,
                motion,
              }))
            : [{ element, motion }];
        })
        .filter(({ element }) => element.getClientRects().length > 0)
        .map(({ element, motion }) => {
          const style = getComputedStyle(element);
          const translate =
            style.translate === "none" ? "0px 0px" : style.translate;
          const box = element.getBoundingClientRect();
          const parts = ["lines", "open"].includes(motion)
            ? [...element.querySelectorAll<HTMLElement>(partsOf)]
            : [];
          return {
            motion,
            top: box.top,
            bottom: box.bottom,
            opacity: Number(style.opacity),
            shift: Number.parseFloat(translate.split(" ")[1] ?? "0"),
            animations: element
              .getAnimations({ subtree: true })
              // The appearances; the drift of a photo with the scroll
              // (motion-drift) is no appearance and never ends.
              .filter((animation) => {
                const name = (animation as CSSAnimation).animationName ?? "";
                return name.startsWith("motion-") && name !== "motion-drift";
              }).length,
            state: element.getAttribute("data-motion-state"),
            parts: parts.length,
            hiddenParts: parts.filter((part) => {
              const look = getComputedStyle(part);
              return look.transform !== "none" || look.opacity !== "1";
            }).length,
          };
        }),
    PARTS,
  );
}

/** The blocks that are not seen in full, or not in their place. */
const unsettled = async (page: Page) =>
  (await readBlocks(page)).filter(
    (block) =>
      block.motion !== "parallax" &&
      (block.opacity !== 1 || block.shift !== 0 || block.hiddenParts > 0),
  );

/** What a block looks like while it stands: seen in full, in its place. */
const STANDS = { opacity: 1, shift: 0, animations: 0, hiddenParts: 0 };

/**
 * Down to the end of the page, in one jump: every block is reached. The
 * scroll has stopped once the page has shown where it is, two frames on.
 */
async function scrollToEnd(page: Page) {
  await page.evaluate(async () => {
    window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" });
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
}

/**
 * Has the page note, from its first moment on, every block that begins to
 * appear while it is above the window: nobody would see that, the block
 * has to stand there instead. Before the page opens; the answer reads how
 * many did so far.
 */
async function noteAppearingAbove(page: Page): Promise<() => Promise<number>> {
  await page.addInitScript(() => {
    const above: Element[] = [];
    new MutationObserver((records) => {
      for (const { target } of records) {
        if (!(target instanceof Element)) continue;
        if (target.getAttribute("data-motion-state") !== "appearing") continue;
        if (target.getBoundingClientRect().bottom <= 0) above.push(target);
      }
    }).observe(document, {
      attributes: true,
      attributeFilter: ["data-motion-state"],
      subtree: true,
    });
    Object.assign(window, { appearedAbove: above });
  });
  return () =>
    page.evaluate(
      () =>
        (window as unknown as { appearedAbove: Element[] }).appearedAbove
          .length,
    );
}

/**
 * Watches from now on, frame by frame, every block that is seen in full
 * now (it stands or has appeared): `faded` then tells how many of them
 * were ever seen less than in full, or out of their place.
 */
async function watchForFading(page: Page): Promise<() => Promise<number>> {
  await page.evaluate(() => {
    const blocks = [
      ...document.querySelectorAll<HTMLElement>(
        '[data-motion="reveal"], [data-motion="stagger"] > *, [data-motion="each"] > *, [data-motion="enter"], [data-motion="enter-stagger"] > *',
      ),
    ].filter((block) => {
      const style = getComputedStyle(block);
      return (
        block.getClientRects().length > 0 &&
        style.opacity === "1" &&
        style.translate === "none"
      );
    });
    const faded = new Set<HTMLElement>();
    const look = () => {
      for (const block of blocks) {
        if (block.getClientRects().length === 0) continue;
        const style = getComputedStyle(block);
        if (style.opacity !== "1" || style.translate !== "none") {
          faded.add(block);
        }
      }
      requestAnimationFrame(look);
    };
    look();
    Object.assign(window, { fadedBlocks: faded });
  });
  return () =>
    page.evaluate(
      () =>
        (window as unknown as { fadedBlocks: Set<HTMLElement> }).fadedBlocks
          .size,
    );
}

test.describe("with motion", () => {
  for (const path of MOTION_PAGES) {
    test(`${path}: blocks wait below the window, and all are seen at the end`, async ({
      page,
    }) => {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      const height = page.viewportSize()?.height ?? 0;

      // What is in the window as the page opens is seen at once, in full.
      const before = await readBlocks(page);
      expect(before.length).toBeGreaterThan(0);
      for (const block of before.filter(appears)) {
        if (block.top < height && block.bottom > 0) {
          expect(block).toMatchObject(STANDS);
        }
      }

      // Below the window a block waits, not seen and a little lower; a
      // heading and a photo wait behind their masks, every part of them.
      // Once the script has looked, none is left there as it stood.
      const below = async () =>
        (await readBlocks(page)).filter(
          (block) => appears(block) && block.top > height + SHIFT,
        );
      await expect
        .poll(async () =>
          (await below()).filter(({ state }) => state !== "waiting"),
        )
        .toEqual([]);
      for (const block of await below()) {
        if (block.parts > 0) {
          expect(block).toMatchObject({
            opacity: 1,
            shift: 0,
            hiddenParts: block.parts,
          });
        } else {
          expect(block).toMatchObject({ opacity: 0, shift: SHIFT });
        }
      }
      // The script has looked by now, and what is in the window stands as
      // before: it never took a state.
      for (const block of (await readBlocks(page)).filter(appears)) {
        if (block.top < height && block.bottom > 0) {
          expect(block).toMatchObject({ ...STANDS, state: null });
        }
      }

      // After a jump to the end every block is there, and nothing is left
      // of the motion: no state, no animation.
      await scrollToEnd(page);
      await expect.poll(() => unsettled(page)).toEqual([]);
      await expect
        .poll(() => page.locator("[data-motion-state]").count())
        .toBe(0);
      for (const block of await readBlocks(page)) {
        expect(Math.abs(block.shift)).toBeLessThanOrEqual(PARALLAX);
        if (appears(block)) {
          expect(block).toMatchObject({ state: null, animations: 0 });
        }
      }
    });
  }

  for (const path of ["/karriere", "/leistungen", "/ueber-uns"]) {
    test(`${path}: a block appears once, in its time, and never fades again`, async ({
      page,
    }) => {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      await expect
        .poll(() => page.locator(BLOCK_WAITING).count())
        .toBeGreaterThan(0);

      // The first block that waits comes into the window: it appears from
      // nothing, 24px lower, in 500 to 700 ms, and is at rest within a
      // second. The page itself notes each change of its state, so the
      // test does not have to catch the half second in which it appears.
      const first = page.locator(BLOCK_WAITING).first();
      await first.evaluate((element) => {
        const changes: unknown[] = [];
        new MutationObserver(() => {
          const [animation] = element.getAnimations();
          const timing = animation?.effect?.getTiming();
          const [from] =
            (animation?.effect as KeyframeEffect | undefined)?.getKeyframes() ??
            [];
          changes.push({
            state: element.getAttribute("data-motion-state"),
            at: performance.now(),
            name: (animation as CSSAnimation | undefined)?.animationName,
            duration: Number(timing?.duration ?? 0),
            iterations: timing?.iterations,
            from: from ? `${from.opacity} ${from.translate}` : undefined,
            opacity: getComputedStyle(element).opacity,
            translate: getComputedStyle(element).translate,
          });
        }).observe(element, {
          attributes: true,
          attributeFilter: ["data-motion-state"],
        });
        Object.assign(window, { blockChanges: changes });
        element.scrollIntoView({ block: "center", behavior: "instant" });
      });
      type Change = {
        state: string | null;
        at: number;
        name?: string;
        duration: number;
        iterations?: number;
        from?: string;
        opacity: string;
        translate: string;
      };
      const changes = () =>
        page.evaluate(
          () => (window as unknown as { blockChanges: Change[] }).blockChanges,
        );
      await expect
        .poll(async () => (await changes()).map(({ state }) => state))
        .toEqual(["appearing", null]);
      const [appearing, stands] = await changes();
      expect(appearing).toMatchObject({
        name: "motion-reveal",
        iterations: 1,
        from: `0 0px ${SHIFT}px`,
      });
      expect(appearing.duration).toBeGreaterThanOrEqual(500);
      expect(appearing.duration).toBeLessThanOrEqual(700);
      expect(stands).toMatchObject({ opacity: "1", translate: "none" });
      expect(stands.name).toBeUndefined();
      expect(stands.at - appearing.at).toBeGreaterThanOrEqual(500);
      expect(stands.at - appearing.at).toBeLessThanOrEqual(AT_REST);

      // Down to the end, and at rest: every block is seen in full, every
      // heading and every photo in its place.
      await scrollToEnd(page);
      await page.waitForTimeout(SETTLED);
      expect(await unsettled(page)).toEqual([]);

      // Back to the top and down again, by the wheel: nothing fades.
      const faded = await watchForFading(page);
      await page.mouse.move(400, 400);
      const length = await page.evaluate(() => document.body.scrollHeight);
      for (const direction of [-1, 1]) {
        for (let moved = 0; moved < length; moved += 600) {
          await page.mouse.wheel(0, direction * 600);
          await page.waitForTimeout(60);
        }
        await page.waitForTimeout(SETTLED);
        expect(await unsettled(page)).toEqual([]);
      }
      expect(await faded()).toBe(0);
      expect(await page.locator("[data-motion-state]").count()).toBe(0);
    });
  }

  for (const [what, selector, keyframes, token] of [
    [
      "the lines of a heading rise from behind their mask",
      '[data-motion="lines"][data-motion-state="waiting"]',
      ["motion-rise"],
      900,
    ],
    [
      "a photograph opens from below, cut by its frame",
      'section[aria-labelledby="leistungen-titel"] [data-motion="open"][data-motion-state="waiting"]',
      ["motion-follow", "motion-open", "motion-open-stay", "motion-settle"],
      1100,
    ],
  ] as const) {
    test(`the home page: ${what}, once, and then stand`, async ({ page }) => {
      await page.goto("/");
      await expect(page.locator("h1")).toBeVisible();
      await expect
        .poll(() => page.locator(selector).count())
        .toBeGreaterThan(0);

      // This very one: the next in line waits by then.
      const first = await page.locator(selector).first().elementHandle();
      if (!first) throw new Error("nothing waits");
      await first.evaluate((element) => {
        const changes: unknown[] = [];
        new MutationObserver(() => {
          const moving = element
            .getAnimations({ subtree: true })
            .filter((animation) => animation instanceof CSSAnimation);
          changes.push({
            state: element.getAttribute("data-motion-state"),
            names: [
              ...new Set(
                moving.map(
                  (animation) => (animation as CSSAnimation).animationName,
                ),
              ),
            ].sort(),
            durations: [
              ...new Set(
                moving.map((animation) =>
                  Number(animation.effect?.getTiming().duration ?? 0),
                ),
              ),
            ],
            // Only what the compositor moves by itself: no layout, no paint.
            properties: [
              ...new Set(
                moving.flatMap((animation) =>
                  (
                    (animation.effect as KeyframeEffect).getKeyframes() ?? []
                  ).flatMap((frame) =>
                    Object.keys(frame).filter(
                      (key) =>
                        ![
                          "offset",
                          "easing",
                          "composite",
                          "computedOffset",
                        ].includes(key),
                    ),
                  ),
                ),
              ),
            ].sort(),
          });
        }).observe(element, {
          attributes: true,
          attributeFilter: ["data-motion-state"],
        });
        Object.assign(window, { partChanges: changes });
        element.scrollIntoView({ block: "center", behavior: "instant" });
      });
      type Change = {
        state: string | null;
        names: string[];
        durations: number[];
        properties: string[];
      };
      const changes = () =>
        page.evaluate(
          () => (window as unknown as { partChanges: Change[] }).partChanges,
        );
      await expect
        .poll(async () => (await changes()).map(({ state }) => state))
        .toEqual(["appearing", null]);
      const [appearing, stands] = await changes();

      expect(appearing.names).toEqual([...keyframes]);
      expect(appearing.durations).toContain(token);
      expect(Math.max(...appearing.durations)).toBeLessThanOrEqual(SETTLED);
      for (const property of appearing.properties) {
        expect(["transform", "opacity"]).toContain(property);
      }
      // It stands: nothing of the motion is left on it or inside it.
      expect(stands.names).toEqual([]);
      const hidden = await first.evaluate(
        (element, partsOf) =>
          [...element.querySelectorAll<HTMLElement>(partsOf)].filter((part) => {
            const look = getComputedStyle(part);
            return look.transform !== "none" || look.opacity !== "1";
          }).length,
        PARTS,
      );
      expect(hidden).toBe(0);
    });
  }

  test("only the blocks within a screen of the window wait with layers of their own", async ({
    page,
  }) => {
    // Session 77 (docs/review-s76.md П8): a layer for every waiting block
    // of a page cost memory and bought no frame.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/ueber-uns");
    await page.waitForTimeout(500);
    const blocks = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('[data-motion-state="waiting"]')].map(
          (block) => ({
            top: block.getBoundingClientRect().top / window.innerHeight,
            soon: block.hasAttribute("data-motion-soon"),
          }),
        ),
      );
    const waiting = await blocks();
    expect(waiting.some(({ top }) => top > 2.2)).toBe(true);
    for (const { top, soon } of waiting) {
      if (top > 2.2)
        expect(soon, `a block ${top.toFixed(1)} screens down`).toBe(false);
      if (top < 1.9)
        expect(soon, `a block ${top.toFixed(1)} screens down`).toBe(true);
    }
    // Further on, the blocks that come near get theirs.
    await page.evaluate(() => window.scrollBy(0, window.innerHeight * 2));
    await page.waitForTimeout(500);
    for (const { top, soon } of await blocks()) {
      if (top < 1.9) expect(soon).toBe(true);
    }
  });

  test("a block passed in one jump stands when the visitor scrolls back", async ({
    page,
  }) => {
    const appearedAbove = await noteAppearingAbove(page);
    await page.goto("/karriere");
    await expect
      .poll(() => page.locator('[data-motion-state="waiting"]').count())
      .toBeGreaterThan(1);
    await scrollToEnd(page);
    await page.waitForTimeout(SETTLED);

    // What the jump passed stands above the window, and never appeared.
    const passed = (await readBlocks(page)).filter(
      (block) => appears(block) && block.bottom <= 0,
    );
    expect(passed.length).toBeGreaterThan(1);
    for (const block of passed) {
      expect(block).toMatchObject({ ...STANDS, state: null });
    }
    expect(await appearedAbove()).toBe(0);

    const faded = await watchForFading(page);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.mouse.move(400, 400);
    const length = await page.evaluate(() => document.body.scrollHeight);
    for (let moved = 0; moved < length; moved += 500) {
      await page.mouse.wheel(0, 500);
      await page.waitForTimeout(60);
    }
    expect(await faded()).toBe(0);
  });

  test("a page opened further down shows what is above it without motion", async ({
    page,
  }) => {
    const appearedAbove = await noteAppearingAbove(page);
    await page.goto("/karriere#bewerben-titel");
    await expect(page.locator("#bewerben-titel")).toBeInViewport();
    const above = async () =>
      (await readBlocks(page)).filter(
        (block) => appears(block) && block.bottom <= 0,
      );
    expect((await above()).length).toBeGreaterThan(0);
    for (const block of await above()) {
      expect(block).toMatchObject(STANDS);
    }
    // The same once the script has looked, whenever that was: none of them
    // waits, appears or ever began to.
    await page.waitForLoadState("load");
    await page.waitForTimeout(AT_REST);
    for (const block of await above()) {
      expect(block).toMatchObject({ ...STANDS, state: null });
    }
    expect(await appearedAbove()).toBe(0);
    const faded = await watchForFading(page);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(300);
    expect(await faded()).toBe(0);
  });

  test("only the photos of the first screens, the dark bands and a project drift, behind their frames", async ({
    page,
  }) => {
    // Decision 13 (session 78): the photo of a first screen, of a dark
    // band of the workshop and the large photo of a project lag a little
    // behind the page; nothing else drifts (the drawings in code did,
    // until B3). The frame stands and cuts the photo; the text stands.
    const DRIFTING: Record<string, number> = {
      "/": 2,
      "/en": 2,
      "/leistungen": 1,
      "/leistungen/kuechen": 1,
      "/referenzen": 0,
      "/referenzen/wohnkueche-in-eiche": 1,
      "/ueber-uns": 2,
      "/en/about": 2,
      "/en/request": 0,
      "/karriere": 2,
      "/karriere/monteur": 1,
      "/karriere/danke": 1,
      "/anfrage": 0,
      "/anfrage/danke": 1,
      "/kontakt": 1,
      "/impressum": 0,
      "/datenschutz": 0,
      [NOT_FOUND]: 0,
    };
    for (const path of MOTION_PAGES) {
      await page.goto(path);
      await expect(page.locator('[data-motion="parallax"]'), path).toHaveCount(
        0,
      );
      const frames = page.locator(".photo[data-drift]");
      await expect(frames, path).toHaveCount(DRIFTING[path] ?? -1);
      // Each is the page's first photo or stands on a dark band.
      for (const frame of await frames.all()) {
        const place = await frame.evaluate((element) => ({
          first:
            element.querySelector("img")?.getAttribute("fetchpriority") ===
            "high",
          dark: element.closest(".bg-nacht") !== null,
        }));
        expect(place.first || place.dark, path).toBe(true);
      }
    }
  });

  test("a drifting photo lags behind the page by 8 % of its frame at most, and never shows an edge", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const path of ["/", "/ueber-uns", "/referenzen/wohnkueche-in-eiche"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const count = await page.locator(".photo[data-drift]").count();
      expect(count, path).toBeGreaterThan(0);
      for (let index = 0; index < count; index += 1) {
        const frame = page.locator(".photo[data-drift]").nth(index);
        // Its pass through the window, in places of the page.
        const pass = await frame.evaluate((element) => {
          const box = element.getBoundingClientRect();
          const top = box.top + window.scrollY;
          const end =
            document.documentElement.scrollHeight - window.innerHeight;
          return {
            from: Math.max(0, top - window.innerHeight),
            to: Math.min(end, top + box.height),
          };
        });
        const places: { above: number; below: number; height: number }[] = [];
        const steps = 10;
        for (let step = 0; step <= steps; step += 1) {
          const y = Math.round(
            pass.from + ((pass.to - pass.from) * step) / steps,
          );
          await page.evaluate((top) => window.scrollTo(0, top), y);
          await page.evaluate(
            () =>
              new Promise((resolve) =>
                requestAnimationFrame(() => requestAnimationFrame(resolve)),
              ),
          );
          places.push(
            await frame.evaluate((element) => {
              const box = element.getBoundingClientRect();
              const layer = element
                .querySelector(".photo-drift")
                ?.getBoundingClientRect();
              return {
                above: layer ? box.top - layer.top : 0,
                below: layer ? layer.bottom - box.bottom : 0,
                height: box.height,
              };
            }),
          );
        }
        // No edge: the layer reaches past the frame above and below.
        for (const place of places) {
          expect(place.above, path).toBeGreaterThanOrEqual(-0.5);
          expect(place.below, path).toBeGreaterThanOrEqual(-0.5);
        }
        // It moves against its frame, by 8 % of the frame's height over
        // the whole pass at most.
        const tops = places.map((place) => place.above);
        const travel = Math.max(...tops) - Math.min(...tops);
        expect(travel, `${path}: drift of photo ${index}`).toBeGreaterThan(2);
        expect(travel).toBeLessThanOrEqual(places[0].height * 0.08 + 1);
      }
    }
  });

  test("each photo that opens has its photo in a frame that hides what it cuts", async ({
    page,
  }) => {
    await page.goto("/");
    const opening = page.locator('main [data-motion="open"]');
    await expect(opening).toHaveCount(10);
    await expect(opening.locator(".photo-clip img")).toHaveCount(10);
    for (const clip of await page.locator(".photo-clip").all()) {
      await expect(clip).toHaveCSS("overflow", "hidden");
    }
  });

  test("on the phone every block is seen at the end too", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of [
      "/",
      "/referenzen",
      "/ueber-uns",
      "/anfrage",
      "/kontakt",
      "/karriere",
      "/impressum",
      NOT_FOUND,
    ]) {
      await page.goto(path);
      await scrollToEnd(page);
      await expect.poll(() => unsettled(page)).toEqual([]);
    }
  });

  test("the blocks move without shifting the layout", async ({ page }) => {
    await page.goto("/ueber-uns");
    await page.evaluate(() => {
      const shifts: number[] = [];
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          shifts.push((entry as unknown as { value: number }).value);
        }
      }).observe({ type: "layout-shift", buffered: false });
      Object.assign(window, { motionShifts: shifts });
    });
    await page.mouse.move(400, 400);
    for (let step = 0; step < 12; step += 1) {
      await page.mouse.wheel(0, 400);
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(500);
    const shifts = await page.evaluate(
      () => (window as unknown as { motionShifts: number[] }).motionShifts,
    );
    expect(shifts.reduce((sum, value) => sum + value, 0)).toBe(0);
  });
});

test.describe("the first screen", () => {
  for (const path of MOTION_PAGES) {
    test(`${path}: appears by itself, never from nothing`, async ({ page }) => {
      await page.goto(path);
      const heading = page.locator("h1");
      await expect(heading).toBeInViewport();

      // It ends without a scroll, and nothing of it stays on the block.
      await expect
        .poll(async () =>
          (await readBlocks(page)).filter(
            (block) =>
              isEnter(block) &&
              (block.opacity !== 1 || block.shift !== 0 || block.animations),
          ),
        )
        .toEqual([]);

      // The title of the home page arrives word by word (below).
      if (path === "/") return;

      // Started again and held at its first frame, the heading is there:
      // word by word, as on the home page (enter-words, session 77), or as
      // a whole where it cannot be split (enter: a job's "(m/w/d)", the
      // legal pages).
      const first = await heading.evaluate((element) => {
        const words = element.matches("[data-motion='enter-words']");
        const block = words
          ? element.querySelector<HTMLElement>(".word > span")
          : element.closest<HTMLElement>(
              "[data-motion='enter'], [data-motion='enter-stagger'] > *",
            );
        if (!block) return null;
        block.style.animationName = "none";
        block.getBoundingClientRect();
        block.style.animationName = "";
        const [animation] = block.getAnimations();
        if (!animation) return null;
        animation.pause();
        animation.currentTime = 0;
        const { opacity, translate } = getComputedStyle(block);
        const duration = Number(animation.effect?.getTiming().duration);
        return { words, opacity, translate, duration };
      });
      expect(first, "the heading has an animation of its own").not.toBeNull();
      expect(Number(first?.opacity)).toBe(ENTER.opacity);
      if (!first?.words) {
        expect(first?.translate).toBe(`0px ${ENTER.shift}px`);
      }
      expect(first?.duration).toBeGreaterThanOrEqual(500);
      expect(first?.duration).toBeLessThanOrEqual(700);
    });
  }

  test("the title of the home page arrives word by word, never from nothing, and its photo is there from the first frame", async ({
    page,
  }) => {
    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/");
      const heading = page.locator("h1");
      await expect(heading).toHaveAttribute("data-motion", "enter-words");
      await expect(heading).toBeInViewport();

      // It ends by itself and leaves nothing on the words.
      await expect
        .poll(() =>
          heading.evaluate(
            (element) => element.getAnimations({ subtree: true }).length,
          ),
        )
        .toBe(0);

      // Started again and held at its first frame: every word is there,
      // a fifth seen and a little below its line; the last one starts
      // well within half a second.
      const words = await heading.evaluate((element) => {
        const spans = [
          ...element.querySelectorAll<HTMLElement>(".word > span"),
        ];
        return spans.map((span) => {
          span.style.animationName = "none";
          span.getBoundingClientRect();
          span.style.animationName = "";
          const [animation] = span.getAnimations();
          if (!animation) return null;
          animation.pause();
          animation.currentTime = Number(
            animation.effect?.getTiming().delay ?? 0,
          );
          const { opacity, transform } = getComputedStyle(span);
          const timing = animation.effect?.getTiming();
          return {
            opacity: Number(opacity),
            below: new DOMMatrixReadOnly(transform).m42,
            size: Number.parseFloat(getComputedStyle(span).fontSize),
            delay: Number(timing?.delay ?? 0),
            duration: Number(timing?.duration ?? 0),
          };
        });
      });
      expect(words.length).toBeGreaterThan(3);
      for (const word of words) {
        expect(word?.opacity).toBeCloseTo(ENTER.opacity, 5);
        expect(word?.below).toBeGreaterThan(0);
        // --motion-arrive: a fifth of the letter's height at most.
        expect(word?.below).toBeLessThan((word?.size ?? 0) * 0.2);
        expect(word?.duration).toBeGreaterThanOrEqual(500);
        expect(word?.duration).toBeLessThanOrEqual(700);
        expect(word?.delay).toBeLessThan(500);
      }

      // The photo of the first screen does not appear: it is the largest
      // picture of the page and is painted as soon as it arrives. Its one
      // animation is the drift with the scroll (decision 13), tied to its
      // frame's pass through the window, not to the clock.
      const photo = page.locator(
        'section[aria-labelledby="hero-titel"] [data-photo]',
      );
      await expect(photo).not.toHaveAttribute("data-motion");
      expect(
        await photo.evaluate((frame) =>
          frame.getAnimations({ subtree: true }).map((animation) => ({
            name: (animation as CSSAnimation).animationName,
            byScroll: animation.timeline?.constructor.name === "ViewTimeline",
          })),
        ),
      ).toEqual([{ name: "motion-drift", byScroll: true }]);
    }
  });

  test("a page opens without a layout shift of its own", async ({ page }) => {
    for (const path of [
      "/",
      "/anfrage",
      "/kontakt",
      "/karriere",
      "/impressum",
    ]) {
      await page.goto(path);
      await page.waitForTimeout(1200);
      const shift = await page.evaluate(
        () =>
          new Promise<number>((resolve) => {
            new PerformanceObserver((list) => {
              resolve(
                list
                  .getEntries()
                  .reduce(
                    (sum, entry) =>
                      sum + (entry as unknown as { value: number }).value,
                    0,
                  ),
              );
            }).observe({ type: "layout-shift", buffered: true });
            // No entry at all is no shift.
            setTimeout(() => resolve(0), 300);
          }),
      );
      // The web font replacing its fallback may move a line by a hair
      // (0.0005 at most, also with reduced motion); 0.1 is the good CLS.
      expect(shift, path).toBeLessThan(0.001);
    }
  });

  test("a page shorter than the window shows everything at once", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 1800 });
    for (const path of [NOT_FOUND, "/kontakt", "/anfrage/danke"]) {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      await expect
        .poll(async () =>
          (await readBlocks(page)).filter(
            (block) =>
              block.opacity !== 1 || block.shift !== 0 || block.hiddenParts > 0,
          ),
        )
        .toEqual([]);
      // Nothing waits for a scroll that cannot come.
      await page.waitForTimeout(300);
      expect(await page.locator("[data-motion-state]").count()).toBe(0);
    }
  });
});

test.describe("forms", () => {
  test("a field at the bottom edge is seen in full once it has the focus", async ({
    page,
  }) => {
    await page.goto("/karriere");
    const field = page.locator("#application-email");
    const block = page.locator("[data-motion='each'] > *", { has: field });
    await expect(block).toHaveAttribute("data-motion-state", "waiting");
    // It comes in and starts to appear; held there, a little way in, so
    // the test does not race the half second of its motion.
    await block.evaluate((element) => {
      new MutationObserver(() => {
        for (const animation of element.getAnimations()) {
          animation.pause();
          animation.currentTime = 100;
        }
      }).observe(element, {
        attributes: true,
        attributeFilter: ["data-motion-state"],
      });
      const top = element.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: top - window.innerHeight + 70,
        behavior: "instant",
      });
    });
    const opacity = () =>
      block.evaluate((element) => Number(getComputedStyle(element).opacity));
    await expect.poll(opacity).toBeLessThan(0.9);
    await expect(block).toHaveAttribute("data-motion-state", "appearing");

    await field.evaluate((element) => element.focus({ preventScroll: true }));
    expect(await opacity()).toBe(1);
    await expect(block).toHaveCSS("translate", "none");
    // For good: it does not appear again once the keyboard has left.
    await expect(block).not.toHaveAttribute("data-motion-state");
    await field.evaluate((element) => element.blur());
    expect(await opacity()).toBe(1);
    expect(
      await block.evaluate((element) => element.getAnimations().length),
    ).toBe(0);
  });

  test("a field below the window is seen in full while it has the focus", async ({
    page,
  }) => {
    await page.goto("/karriere");
    const field = page.locator("#application-email");
    const block = page.locator("[data-motion='each'] > *", { has: field });
    await expect(block).toHaveAttribute("data-motion-state", "waiting");
    await expect(block).toHaveCSS("opacity", "0");
    await field.evaluate((element) => element.focus({ preventScroll: true }));
    await expect(block).toHaveCSS("opacity", "1");
    await expect(block).toHaveCSS("translate", "none");
  });

  test("errors are there at once and start no motion; the next step appears", async ({
    page,
  }) => {
    await page.goto("/anfrage");
    const running = () =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter(
              (animation) =>
                (animation as CSSAnimation).animationName === "motion-enter",
            ).length,
      );
    await expect.poll(running).toBe(0);

    await page.getByRole("button", { name: /^Weiter/ }).click();
    const summary = page.locator("form").getByRole("alert").first();
    await expect(summary).toBeVisible();
    expect(await running()).toBe(0);
    expect(
      await summary.evaluate(
        (element) => element.closest("[data-motion]") !== null,
      ),
    ).toBe(false);
    await expect(page.locator("#request-projectType")).toBeFocused();

    await page.getByRole("radio").first().check();
    await page.locator("#request-description").fill("Ein Schrank im Flur.");
    await page.getByRole("button", { name: /^Weiter/ }).click();
    await expect(page.locator("#request-step-2")).toBeFocused();
    expect(await running()).toBeGreaterThan(0);
    await expect.poll(running).toBe(0);
    await expect(page.locator("#request-postalCode")).toBeVisible();
  });
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  for (const path of MOTION_PAGES) {
    test(`${path}: every block stands, seen at once`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      const blocks = await readBlocks(page);
      expect(blocks.length).toBeGreaterThan(0);
      for (const block of blocks) {
        expect(block).toMatchObject({ opacity: 1, shift: 0, animations: 0 });
      }
      // Also once the script has looked at them, and after a scroll.
      await page.waitForTimeout(300);
      await scrollToEnd(page);
      for (const block of await readBlocks(page)) {
        expect(block).toMatchObject({ opacity: 1, shift: 0, animations: 0 });
      }
    });
  }

  test("the photos that drift with motion stand: their layer is the frame, and nothing runs", async ({
    page,
  }) => {
    for (const path of ["/", "/ueber-uns", "/referenzen/wohnkueche-in-eiche"]) {
      await page.goto(path);
      const frames = page.locator(".photo[data-drift]");
      expect(await frames.count(), path).toBeGreaterThan(0);
      for (const y of [0, 600, 1800]) {
        await page.evaluate((top) => window.scrollTo(0, top), y);
        const layers = await frames.evaluateAll((all) =>
          all.map((frame) => {
            const box = frame.getBoundingClientRect();
            const layer = frame.querySelector<HTMLElement>(".photo-drift");
            const inner = layer?.getBoundingClientRect();
            return {
              top: Math.abs((inner?.top ?? 0) - box.top),
              height: Math.abs((inner?.height ?? 0) - box.height),
              running: layer?.getAnimations().length ?? -1,
            };
          }),
        );
        for (const layer of layers) {
          expect(layer).toEqual({ top: 0, height: 0, running: 0 });
        }
      }
    }
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  for (const path of MOTION_PAGES.filter((path) => path !== NOT_FOUND)) {
    test(`${path}: every block is seen, wherever it stands`, async ({
      page,
    }) => {
      await page.goto(path);
      // The first screen appears by the clock, within a second.
      await page.waitForTimeout(AT_REST);
      const blocks = await readBlocks(page);
      expect(blocks.length).toBeGreaterThan(0);
      // Nothing waits for a script: a block below the window is there
      // already, and only a picture that drifts has an animation (CSS).
      const below = blocks.filter(appears);
      expect(below.length).toBeGreaterThan(0);
      for (const block of below) {
        expect(block).toMatchObject({
          opacity: 1,
          shift: 0,
          animations: 0,
          state: null,
        });
      }
      for (const block of blocks) {
        expect(block.opacity).toBe(1);
        expect(Math.abs(block.shift)).toBeLessThanOrEqual(PARALLAX);
      }
    });
  }
});

test("the header, the mobile bar and the wardrobe never move with it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const still = "header, [data-sticky-bar], #szene-titel";
  await expect(page.locator(still).first()).toBeAttached();
  const moving = await page
    .locator(still)
    .evaluateAll(
      (elements) =>
        elements.filter(
          (element) =>
            element.closest("[data-motion]") ||
            element.querySelector("[data-motion]"),
        ).length,
    );
  expect(moving).toBe(0);
});

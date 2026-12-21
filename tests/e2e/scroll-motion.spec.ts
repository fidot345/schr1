import { expect, type Page, test } from "./support/test";

/*
 * Motion on a page, AGENTS.md rule 13: the first screen appears as the
 * page opens, the blocks below once as they come into the window
 * (src/lib/reveal.ts) and then stay as they are. A block fades in and
 * rises; the lines of a section's heading rise from behind their mask; a
 * photograph appears by its opacity alone, in 300 ms (decision 16, session
 * 80; it opened from below, cut by its frame, since session 75), and the
 * photo of a first screen does not appear at all: it stands. Every block
 * is seen in the end and never fades again,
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

/** --motion-shift, 24px: where a block waits and appears from. */
const SHIFT = 24;

/**
 * A block has appeared for good this long after it came into the window:
 * --motion-duration (600 ms) after the longest wait of a row (three times
 * --motion-delay, 240 ms).
 */
const AT_REST = 1000;

/**
 * The lines of a heading take longer, AGENTS.md rule 13: a line
 * --motion-rise (900 ms) and each next one --motion-line-delay later. A
 * photo stands (decision 17), and what stands under it follows 300 ms
 * later. All of it stands within two seconds.
 */
const SETTLED = 2000;

/** The parts of a heading or a photo that move inside it, in its place. */
const PARTS = ".word > span, .photo-clip, [data-follows]";

/** A block that fades in and rises as a whole, as it waits. */
const BLOCK_WAITING =
  '[data-motion="reveal"][data-motion-state="waiting"], [data-motion="stagger"] > [data-motion-state="waiting"], [data-motion="each"] > [data-motion-state="waiting"]';

/** The motions that follow the clock as the page opens, not the scroll. */
const isEnter = ({ motion }: Block) => motion.startsWith("enter");

/** The motions of a block that appears as it comes into the window. */
const appears = ({ motion }: Block) => !motion.startsWith("enter");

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
   * A heading that appears line by line and a block with a photo stand in
   * their place themselves; their parts do it: the words of the lines, the
   * layer of the photo, what stands under it. How many there are.
   */
  parts: number;
  /**
   * How many of the parts wait unseen below the window: the words of the
   * lines and what stands under a photo — not the photo's layer, which
   * stands (decision 17, session 81).
   */
  waiting: number;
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
              .filter((animation) =>
                (animation as CSSAnimation).animationName?.startsWith(
                  "motion-",
                ),
              ).length,
            state: element.getAttribute("data-motion-state"),
            parts: parts.length,
            waiting: parts.filter((part) =>
              part.matches(".word > span, [data-follows]"),
            ).length,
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
      block.opacity !== 1 || block.shift !== 0 || block.hiddenParts > 0,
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
      // heading waits behind its mask, every word of it, and the text
      // under a photo unseen — the photo itself is there in full (decision
      // 17). Once the script has looked, none is left there as it stood.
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
            hiddenParts: block.waiting,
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
        expect(block.shift).toBe(0);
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
      "a photograph stands and its text follows",
      'section[aria-labelledby="leistungen-titel"] [data-motion="open"][data-motion-state="waiting"]',
      ["motion-follow"],
      600,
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

  test("a photograph below the first screen stands as it comes into the window: nothing hides or moves it, only its text follows, once (decision 17)", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toBeVisible();
    const selector =
      'section[aria-labelledby="leistungen-titel"] [data-motion="open"][data-motion-state="waiting"]';
    await expect.poll(() => page.locator(selector).count()).toBeGreaterThan(0);
    const card = await page.locator(selector).first().elementHandle();
    if (!card) throw new Error("nothing waits");

    /** How the layers of the card's photo look: always the same. */
    const look = () =>
      card.evaluate((element) =>
        [".photo", ".photo-clip", ".photo-inner", "img"].map((part) => {
          const style = getComputedStyle(
            element.querySelector(part) ?? element,
          );
          return {
            part,
            opacity: style.opacity,
            transform: style.transform,
            translate: style.translate,
            scale: style.scale,
            clipPath: style.clipPath,
            mask: style.maskImage,
          };
        }),
      );
    const still = (part: string, opacity: string) => ({
      part,
      opacity,
      transform: "none",
      translate: "none",
      scale: "none",
      clipPath: "none",
      mask: "none",
    });
    // While the card waits, its photo is there in full; only the text
    // under it waits unseen (decision 17: the fade of decision 16 is a
    // switch of the lab panel now).
    expect(await look()).toEqual([
      still(".photo", "1"),
      still(".photo-clip", "1"),
      still(".photo-inner", "1"),
      still("img", "1"),
    ]);
    expect(
      await card.evaluate(
        (element) =>
          getComputedStyle(element.querySelector("[data-follows]") ?? element)
            .opacity,
      ),
    ).toBe("0");

    await card.evaluate((element) => {
      const seen: unknown[] = [];
      const photo = element.querySelector(".photo") ?? element;
      new MutationObserver(() => {
        seen.push({
          state: element.getAttribute("data-motion-state"),
          moving: photo.getAnimations({ subtree: true }).map((animation) => {
            const effect = animation.effect as KeyframeEffect;
            return {
              on: (effect.target as Element | null)?.className ?? "",
              name: (animation as CSSAnimation).animationName ?? "",
              duration: Number(effect.getTiming().duration ?? 0),
              properties: [
                ...new Set(
                  effect
                    .getKeyframes()
                    .flatMap((frame) =>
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
              ],
            };
          }),
        });
      }).observe(element, {
        attributes: true,
        attributeFilter: ["data-motion-state"],
      });
      Object.assign(window, { photoChanges: seen });
      element.scrollIntoView({ block: "center", behavior: "instant" });
    });
    type Moving = {
      on: string;
      name: string;
      duration: number;
      properties: string[];
    };
    type Seen = { state: string | null; moving: Moving[] };
    const seen = () =>
      page.evaluate(
        () => (window as unknown as { photoChanges: Seen[] }).photoChanges,
      );
    await expect
      .poll(async () => (await seen()).map(({ state }) => state))
      .toEqual(["appearing", null]);
    const [appearing, stands] = await seen();
    // Nothing animates the photo or a part of it; the text follows.
    expect(appearing.moving).toEqual([]);
    expect(stands.moving).toEqual([]);
    expect(
      await card.evaluate(
        (element) =>
          getComputedStyle(element.querySelector("[data-follows]") ?? element)
            .opacity,
      ),
    ).toBe("1");
    // It stands, seen in full, as it lay there all along.
    expect(await look()).toEqual([
      still(".photo", "1"),
      still(".photo-clip", "1"),
      still(".photo-inner", "1"),
      still("img", "1"),
    ]);

    // Once: away and back again, and nothing plays or hides it.
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(200);
    await card.evaluate((element) =>
      element.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await page.waitForTimeout(200);
    expect((await seen()).map(({ state }) => state)).toEqual([
      "appearing",
      null,
    ]);
    expect((await look())[1]).toEqual(still(".photo-clip", "1"));
  });

  for (const path of [
    "/",
    "/ueber-uns",
    "/leistungen/kuechen",
    "/referenzen/wohnkueche-in-eiche",
    "/kontakt",
  ]) {
    test(`${path}: the photo of the first screen does not appear, it stands from the start (decision 16)`, async ({
      page,
    }) => {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      const photo = page.locator("main [data-photo]").first();
      await expect(photo).toBeAttached();
      const seen = await photo.evaluate((frame) => ({
        // Neither a block that appears nor inside one, of any kind.
        block: frame.closest("[data-motion]") !== null,
        state: frame.closest("[data-motion-state]") !== null,
        // Nothing animates it, a part of it, or anything around it.
        moving: document
          .getAnimations()
          .filter((animation) => {
            const target = (animation.effect as KeyframeEffect | null)?.target;
            return (
              target != null &&
              (target.contains(frame) || frame.contains(target))
            );
          })
          .map(
            (animation) =>
              (animation as CSSAnimation).animationName ?? "a transition",
          ),
        opacity: [
          frame,
          ...frame.querySelectorAll(".photo-clip, .photo-inner, img"),
        ]
          .map((part) => getComputedStyle(part))
          .map((style) => `${style.opacity} ${style.transform}`),
      }));
      expect(seen).toEqual({
        block: false,
        state: false,
        moving: [],
        opacity: ["1 none", "1 none", "1 none", "1 none"],
      });
      // It is in the first window, where the page opens.
      await expect(photo).toBeInViewport();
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

  test("no picture of a page drifts with the scroll: the drawings that did are photographs", async ({
    page,
  }) => {
    // Since session 77 the inner pages show photographs too: nothing of
    // any page drifts (the drawings in code did, until B3).
    for (const path of MOTION_PAGES) {
      await page.goto(path);
      await expect(page.locator('[data-motion="parallax"]'), path).toHaveCount(
        0,
      );
    }
    await page.goto("/");
    // The two drawings that drifted (careers and about) are photographs
    // now; a photo is cut by its frame and does not move with the page.
    await expect(page.locator('[data-motion="parallax"]')).toHaveCount(0);
    const opening = page.locator('main [data-motion="open"]');
    await expect(opening).toHaveCount(10);
    // Each has a photo in its frame, and the frame hides what it cuts.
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

  test("the title of the home page arrives word by word, never from nothing, and its photo stands from the first frame", async ({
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

      // The photo of the first screen has no motion of its own: it is the
      // largest picture of the page and is painted as soon as it arrives.
      const photo = page.locator(
        'section[aria-labelledby="hero-titel"] [data-photo]',
      );
      await expect(photo).not.toHaveAttribute("data-motion");
      expect(
        await photo.evaluate(
          (frame) => frame.getAnimations({ subtree: true }).length,
        ),
      ).toBe(0);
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
    // 3000 px since decision 16 (session 80): with the large headings and
    // the footer's word in Big Shoulders /kontakt is 2670 px long at this
    // width; 1800 px held it before.
    await page.setViewportSize({ width: 1280, height: 3000 });
    for (const path of [NOT_FOUND, "/kontakt", "/anfrage/danke"]) {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      // The page is shorter than the window: there is nothing to scroll.
      expect(
        await page.evaluate(
          () => document.documentElement.scrollHeight <= window.innerHeight,
        ),
        path,
      ).toBe(true);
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
        expect(block.shift).toBe(0);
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

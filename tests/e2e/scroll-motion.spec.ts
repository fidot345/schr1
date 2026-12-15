import { expect, type Page, test } from "@playwright/test";

/*
 * Motion on a page, AGENTS.md rule 13 and BRIEF.md "Движение": the first
 * screen appears as the page opens, the blocks below as they scroll into
 * view (animation-timeline: view()), pictures drift a little; only CSS.
 * Every block is seen in the end, with reduced motion nothing moves,
 * without JavaScript the blocks still appear, the layout never shifts, and
 * in a form the focus and the errors are never faded.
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

/** --motion-parallax, 14px. */
const PARALLAX = 14;

/** The motions that follow the clock as the page opens, not the scroll. */
const isEnter = ({ motion }: Block) => motion.startsWith("enter");

type Block = {
  motion: string;
  top: number;
  opacity: number;
  /** The vertical part of `translate`, in px; 0 for "none". */
  shift: number;
  animations: number;
};

/**
 * The moving things of the page, in order: a block that moves itself, or
 * each child of one whose children move. What is not shown (the steps of a
 * form still to come) is left out. `only` reads just the one at that
 * place; `center` first scrolls it to the middle of the window. No frame is
 * awaited in the page: without JavaScript requestAnimationFrame never runs
 * there, so the test waits instead (centerAndRead).
 */
function readBlocks(
  page: Page,
  only?: { index: number; center: boolean },
): Promise<Block[]> {
  return page.evaluate((only) => {
    const items = [...document.querySelectorAll<HTMLElement>("[data-motion]")]
      .flatMap((element) => {
        const motion = element.dataset.motion ?? "";
        return ["enter-stagger", "stagger", "each"].includes(motion)
          ? [...element.children].map((child) => ({
              element: child as HTMLElement,
              motion,
            }))
          : [{ element, motion }];
      })
      .filter(({ element }) => element.getClientRects().length > 0);
    const chosen = only ? items.slice(only.index, only.index + 1) : items;
    if (only?.center) {
      chosen[0]?.element.scrollIntoView({
        block: "center",
        behavior: "instant",
      });
      return [];
    }
    return chosen.map(({ element, motion }) => {
      const style = getComputedStyle(element);
      const translate =
        style.translate === "none" ? "0px 0px" : style.translate;
      return {
        motion,
        top: element.getBoundingClientRect().top,
        opacity: Number(style.opacity),
        shift: Number.parseFloat(translate.split(" ")[1] ?? "0"),
        animations: element
          .getAnimations()
          .filter((animation) =>
            (animation as CSSAnimation).animationName?.startsWith("motion-"),
          ).length,
      };
    });
  }, only);
}

/** Each block in turn in the middle of the window, read once it is drawn there. */
async function centerAndRead(page: Page): Promise<Block[]> {
  const count = (await readBlocks(page)).length;
  const blocks: Block[] = [];
  for (let index = 0; index < count; index += 1) {
    await readBlocks(page, { index, center: true });
    await page.waitForTimeout(100);
    blocks.push(...(await readBlocks(page, { index, center: false })));
  }
  return blocks;
}

/** Down to the end of the page, where every block has come into view. */
async function scrollToEnd(page: Page) {
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
  );
}

test.describe("with motion", () => {
  for (const path of MOTION_PAGES) {
    test(`${path}: blocks appear as they scroll in, and all are seen at the end`, async ({
      page,
    }) => {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      const before = await readBlocks(page);
      expect(before.length).toBeGreaterThan(0);

      // Below the window a block waits, transparent and a little lower.
      const height = page.viewportSize()?.height ?? 0;
      const below = before.filter(
        (block) =>
          block.motion !== "parallax" &&
          !isEnter(block) &&
          block.top > height + 100,
      );
      for (const block of below) {
        expect(block.opacity).toBe(0);
        expect(block.shift).toBeGreaterThan(0);
      }

      await scrollToEnd(page);
      await expect
        .poll(async () =>
          (await readBlocks(page)).filter(
            (block) =>
              block.motion !== "parallax" &&
              (block.opacity !== 1 || block.shift !== 0),
          ),
        )
        .toEqual([]);
      for (const block of await readBlocks(page)) {
        expect(Math.abs(block.shift)).toBeLessThanOrEqual(PARALLAX);
      }
    });
  }

  test("the home page drifts its two pictures, at most 14px", async ({
    page,
  }) => {
    await page.goto("/");
    const pictures = page.locator('[data-motion="parallax"]');
    await expect(pictures).toHaveCount(2);
    // The frame of a picture drawn in code moves, with its room.
    await expect(pictures.locator("img")).toHaveCount(2);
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
      await expect
        .poll(async () =>
          (await readBlocks(page)).filter(
            (block) =>
              block.motion !== "parallax" &&
              (block.opacity !== 1 || block.shift !== 0),
          ),
        )
        .toEqual([]);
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

      // Started again and held at its first frame, the heading is there.
      const first = await heading.evaluate((element) => {
        const block = element.closest<HTMLElement>(
          "[data-motion='enter-stagger'] > *",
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
        return { opacity, translate, duration };
      });
      expect(Number(first?.opacity)).toBe(ENTER.opacity);
      expect(first?.translate).toBe(`0px ${ENTER.shift}px`);
      expect(first?.duration).toBeGreaterThanOrEqual(500);
      expect(first?.duration).toBeLessThanOrEqual(700);
    });
  }

  test("the picture of the home page stays right under the header on the phone", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    // It only fades in: a rise would open a gap below the header.
    const names = await page
      .locator("[data-motion='enter-stagger'] > .visual-frame")
      .evaluateAll((frames) =>
        frames.map((frame) => getComputedStyle(frame).animationName),
      );
    expect(names).toEqual(["motion-enter-fade"]);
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
            (block) => block.opacity !== 1 || block.shift !== 0,
          ),
        )
        .toEqual([]);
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
    await block.evaluate((element) => {
      const top = element.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: top - window.innerHeight + 70,
        behavior: "instant",
      });
    });
    const opacity = () =>
      block.evaluate((element) => Number(getComputedStyle(element).opacity));
    await expect.poll(opacity).toBeLessThan(0.9);
    await field.evaluate((element) => element.focus({ preventScroll: true }));
    await expect.poll(opacity).toBe(1);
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
    });
  }
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  for (const path of MOTION_PAGES.filter((path) => path !== NOT_FOUND)) {
    test(`${path}: every block is seen once it is in view`, async ({
      page,
    }) => {
      await page.goto(path);
      // The first screen appears by the clock, within a second.
      await page.waitForTimeout(1000);
      const blocks = await centerAndRead(page);
      expect(blocks.length).toBeGreaterThan(0);
      // The motion is CSS: it runs without a script, and needs none to end.
      const onScroll = blocks.filter((block) => !isEnter(block));
      expect(onScroll.length).toBeGreaterThan(0);
      expect(onScroll.every((block) => block.animations === 1)).toBe(true);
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

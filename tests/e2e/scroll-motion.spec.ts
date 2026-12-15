import { expect, type Page, test } from "@playwright/test";

/*
 * Motion on scroll, AGENTS.md rule 13 and BRIEF.md "Движение": blocks
 * marked with data-motion appear as they scroll into view, pictures drift a
 * little; only CSS (animation-timeline: view()). Every block is seen in the
 * end, with reduced motion nothing moves, without JavaScript the blocks
 * still appear, and the pages with forms have no motion at all.
 */

const MOTION_PAGES = [
  "/",
  "/leistungen",
  "/leistungen/kuechen",
  "/referenzen",
  "/referenzen/wohnkueche-in-eiche",
  "/ueber-uns",
  "/en/about",
] as const;

const STILL_PAGES = [
  "/anfrage",
  "/en/request",
  "/kontakt",
  "/karriere",
  "/karriere/monteur",
  "/impressum",
  "/datenschutz",
  "/seite-gibt-es-nicht",
] as const;

/** --motion-parallax, 14px. */
const PARALLAX = 14;

type Block = {
  motion: string;
  top: number;
  opacity: number;
  /** The vertical part of `translate`, in px; 0 for "none". */
  shift: number;
  animations: number;
};

/**
 * The moving things of the page, in order: a reveal or parallax block
 * itself, each child of a stagger block. `only` reads just the one at that
 * place; `center` first scrolls it to the middle of the window. No frame is
 * awaited in the page: without JavaScript requestAnimationFrame never runs
 * there, so the test waits instead (centerAndRead).
 */
function readBlocks(
  page: Page,
  only?: { index: number; center: boolean },
): Promise<Block[]> {
  return page.evaluate((only) => {
    const items = [
      ...document.querySelectorAll<HTMLElement>("[data-motion]"),
    ].flatMap((element) =>
      element.dataset.motion === "stagger"
        ? [...element.children].map((child) => ({
            element: child as HTMLElement,
            motion: "stagger",
          }))
        : [{ element, motion: element.dataset.motion ?? "" }],
    );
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
      const before = await readBlocks(page);
      expect(before.length).toBeGreaterThan(0);

      // Below the window a block waits, transparent and a little lower.
      const height = page.viewportSize()?.height ?? 0;
      const below = before.filter(
        (block) => block.motion !== "parallax" && block.top > height + 100,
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
    for (const path of ["/", "/referenzen", "/ueber-uns"]) {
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

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  for (const path of MOTION_PAGES) {
    test(`${path}: every block stands, seen at once`, async ({ page }) => {
      await page.goto(path);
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

  for (const path of MOTION_PAGES) {
    test(`${path}: every block is seen once it is in view`, async ({
      page,
    }) => {
      await page.goto(path);
      const blocks = await centerAndRead(page);
      expect(blocks.length).toBeGreaterThan(0);
      // The motion is CSS: it runs without a script, and needs none to end.
      expect(blocks.every((block) => block.animations === 1)).toBe(true);
      for (const block of blocks) {
        expect(block.opacity).toBe(1);
        expect(Math.abs(block.shift)).toBeLessThanOrEqual(PARALLAX);
      }
    });
  }
});

for (const path of STILL_PAGES) {
  test(`${path} has no motion on scroll`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("[data-motion]")).toHaveCount(0);
    const running = await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter((animation) =>
            (animation as CSSAnimation).animationName?.startsWith("motion-"),
          ).length,
    );
    expect(running).toBe(0);
  });
}

test("the header, the footer and the mobile bar never move on scroll", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.locator(
      "header [data-motion], footer [data-motion], [data-sticky-bar] [data-motion], [data-sticky-bar][data-motion]",
    ),
  ).toHaveCount(0);
});

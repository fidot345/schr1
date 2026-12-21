import { expect, type Page, test } from "./support/test";

/*
 * Changes of page (decision 15, session 79; src/lib/view-transitions.ts):
 * a link of the site changes the page softly, through View Transitions;
 * from the list of projects into a project the card's photo flows into the
 * photo of the first screen, and from the services into a service; by the
 * link «← Referenzen» above a project's title the photo flows back into
 * its card, when that card is in the first window of the list (decision
 * 16, session 80). Only
 * transform and opacity, no animated clip-path, nothing longer than
 * 400 ms; none with reduced motion, none for the back button, and a
 * browser without View Transitions just opens the page.
 */

type Seen = {
  /** The pseudo-element each animation of the transition runs on. */
  pseudo: string;
  /** The properties it changes between its first and its last keyframe. */
  changes: string[];
  /** When it ends, delay included, in ms. */
  end: number;
};

declare global {
  interface Window {
    transitions?: Seen[][];
    transitionsStarted?: number;
  }
}

/** For addInitScript: notes every view transition and what it animates. */
function watchTransitions() {
  window.transitions = [];
  window.transitionsStarted = 0;
  const start = Document.prototype.startViewTransition;
  if (!start) return;
  Document.prototype.startViewTransition = function (
    this: Document,
    ...rest: Parameters<Document["startViewTransition"]>
  ) {
    const transition = start.apply(this, rest);
    window.transitionsStarted = (window.transitionsStarted ?? 0) + 1;
    transition.ready.then(
      // One frame later: React shapes the morph of a shared photo when the
      // transition is ready, after this handler.
      () =>
        requestAnimationFrame(() => {
          const seen = document
            .getAnimations()
            .map((animation) => {
              const effect = animation.effect as KeyframeEffect | null;
              if (!effect?.pseudoElement?.startsWith("::view-transition")) {
                return null;
              }
              const frames = effect.getKeyframes();
              const first: Record<string, unknown> = frames[0] ?? {};
              const last: Record<string, unknown> = frames.at(-1) ?? {};
              const skip = ["offset", "computedOffset", "easing", "composite"];
              const changes = [
                ...new Set([...Object.keys(first), ...Object.keys(last)]),
              ].filter(
                (key) =>
                  !skip.includes(key) &&
                  (frames.length < 2 ||
                    String(first[key]) !== String(last[key])),
              );
              return {
                pseudo: effect.pseudoElement,
                changes,
                end: effect.getComputedTiming().endTime as number,
              };
            })
            .filter((item): item is Seen => item !== null);
          window.transitions?.push(seen);
        }),
      () => {},
    );
    return transition;
  };
}

const transitionsOf = (page: Page) =>
  page.evaluate(() => window.transitions ?? []);

/** What may change on the way: transform and opacity, and the blend of the crossfade. */
const ALLOWED = ["transform", "translate", "opacity", "mixBlendMode"];

async function followCard(page: Page, list: string, href: string) {
  await page.goto(list);
  await page.waitForLoadState("networkidle");
  const card = page.locator(`main a[href="${href}"]`).first();
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await card.click();
  await page.waitForURL(`**${href}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

for (const { name, list, href, photo } of [
  {
    name: "a project",
    list: "/referenzen",
    href: "/referenzen/wohnkueche-in-eiche",
    photo: "projekt-wohnkueche-in-eiche",
  },
  {
    name: "a service",
    list: "/leistungen",
    href: "/leistungen/kuechen",
    photo: "leistung-kuechen",
  },
]) {
  test(`the card's photo flows into the first screen of ${name}, by transform and opacity, within 400 ms`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(watchTransitions);
    await followCard(page, list, href);

    await expect.poll(async () => (await transitionsOf(page)).length).toBe(1);
    const [seen] = await transitionsOf(page);
    // The photo flies on its own, moved and scaled.
    const group = seen.filter(
      (item) => item.pseudo === `::view-transition-group(${photo})`,
    );
    expect(group.length, "the photo's group").toBe(1);
    expect(group[0].changes).toEqual(["transform"]);
    // The page that leaves and the one that comes.
    expect(
      seen.some((item) => item.pseudo.startsWith("::view-transition-old(")),
    ).toBe(true);
    expect(
      seen.some((item) => item.pseudo.startsWith("::view-transition-new(")),
    ).toBe(true);
    for (const item of seen) {
      for (const change of item.changes) {
        expect(ALLOWED, `${item.pseudo}: ${change}`).toContain(change);
      }
      expect(item.end, item.pseudo).toBeLessThanOrEqual(400);
    }

    // The photo has landed in the first screen, across the window.
    const landed = page.locator("main [data-photo]").first();
    await expect(landed).toBeInViewport();
  });
}

/** Opens a project and follows the way back to the list above its title. */
async function followBack(page: Page, slug: string) {
  await page.goto(`/referenzen/${slug}`);
  await page.waitForLoadState("networkidle");
  await page.locator("main [data-back-link]").click();
  await page.waitForURL("**/referenzen");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

test("the way back from a project: its photo flows back into its card of the list, by a transform alone, within 400 ms", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(watchTransitions);
  await followBack(page, "wohnkueche-in-eiche");

  await expect.poll(async () => (await transitionsOf(page)).length).toBe(1);
  const [seen] = await transitionsOf(page);
  const group = seen.filter(
    (item) =>
      item.pseudo === "::view-transition-group(projekt-wohnkueche-in-eiche)",
  );
  expect(group.length, "the photo's group").toBe(1);
  expect(group[0].changes).toEqual(["transform"]);
  for (const item of seen) {
    for (const change of item.changes) {
      expect(ALLOWED, `${item.pseudo}: ${change}`).toContain(change);
    }
    expect(item.end, item.pseudo).toBeLessThanOrEqual(400);
  }

  // It has landed in its card, at the top of the list.
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(
    page
      .locator('main a[href="/referenzen/wohnkueche-in-eiche"] [data-photo]')
      .first(),
  ).toBeInViewport();
});

test("a card below the first window takes no photo across the edge: the page just changes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(watchTransitions);
  await followBack(page, "badmoebel-aus-massivholz");

  await expect.poll(async () => (await transitionsOf(page)).length).toBe(1);
  const [seen] = await transitionsOf(page);
  // The list opens at its top, and the project's card is further down.
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(
    page
      .locator(
        'main a[href="/referenzen/badmoebel-aus-massivholz"] [data-photo]',
      )
      .first(),
  ).not.toBeInViewport();
  // Nothing carries the photo anywhere, and no picture of the card comes
  // in from outside the window: the photo of the project fades where it
  // stood, with its page.
  const photo = seen.filter((item) =>
    item.pseudo.endsWith("(projekt-badmoebel-aus-massivholz)"),
  );
  for (const item of photo) {
    expect(item.pseudo).toBe(
      "::view-transition-old(projekt-badmoebel-aus-massivholz)",
    );
    expect(item.changes, item.pseudo).toEqual(["opacity"]);
  }
  // The ordinary change of page: the old one out, the new one in.
  expect(
    seen.some((item) => item.pseudo.startsWith("::view-transition-old(")),
  ).toBe(true);
  expect(
    seen.some((item) => item.pseudo.startsWith("::view-transition-new(")),
  ).toBe(true);
  for (const item of seen) {
    for (const change of item.changes) {
      expect(ALLOWED, `${item.pseudo}: ${change}`).toContain(change);
    }
    expect(item.end, item.pseudo).toBeLessThanOrEqual(400);
  }
});

test("another page changes softly too: the page fades out and the new one rises in", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(watchTransitions);
  await page.goto("/ueber-uns");
  await page
    .getByRole("banner")
    .getByRole("button", { name: "Menü", exact: true })
    .click();
  await page
    .getByRole("dialog", { name: "Menü" })
    .getByRole("link", { name: "Kontakt", exact: true })
    .click();
  await page.waitForURL("**/kontakt");
  await expect.poll(async () => (await transitionsOf(page)).length).toBe(1);
  const [seen] = await transitionsOf(page);
  const out = seen.filter((item) =>
    item.pseudo.startsWith("::view-transition-old("),
  );
  const into = seen.filter((item) =>
    item.pseudo.startsWith("::view-transition-new("),
  );
  expect(out.length).toBeGreaterThan(0);
  expect(into.length).toBeGreaterThan(0);
  for (const item of seen) {
    for (const change of item.changes) {
      expect(ALLOWED, `${item.pseudo}: ${change}`).toContain(change);
    }
    expect(item.end, item.pseudo).toBeLessThanOrEqual(400);
  }
  // At rest the new page is all there, nothing half transparent.
  await page.waitForTimeout(600);
  // The transition is over: no animation of it is left.
  expect(
    await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter((animation) =>
            (
              animation.effect as KeyframeEffect | null
            )?.pseudoElement?.startsWith("::view-transition"),
          ).length,
    ),
  ).toBe(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(
    await page
      .locator("main [data-page-change]")
      .first()
      .evaluate((element) => getComputedStyle(element).opacity),
  ).toBe("1");
});

test.describe("with reduced motion", () => {
  test.use({ colorScheme: "light", reducedMotion: "reduce" });

  test("nothing moves on the way: the page is there at once", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(watchTransitions);
    await followCard(page, "/referenzen", "/referenzen/wohnkueche-in-eiche");
    // The transition is there, and nothing of it moves.
    await expect
      .poll(() => page.evaluate(() => window.transitionsStarted))
      .toBe(1);
    await expect.poll(async () => (await transitionsOf(page)).length).toBe(1);
    const all = (await transitionsOf(page)).flat();
    for (const item of all) {
      expect(item.end, item.pseudo).toBe(0);
    }
  });

  test("nothing moves on the way back either", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(watchTransitions);
    await followBack(page, "wohnkueche-in-eiche");
    await expect.poll(async () => (await transitionsOf(page)).length).toBe(1);
    const all = (await transitionsOf(page)).flat();
    for (const item of all) {
      expect(item.end, item.pseudo).toBe(0);
    }
  });
});

test("a browser without View Transitions just opens the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    Reflect.deleteProperty(Document.prototype, "startViewTransition");
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await followCard(page, "/referenzen", "/referenzen/wohnkueche-in-eiche");
  await expect(page.locator("main [data-photo]").first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("the back button of the browser goes back without a transition, to the list as it was", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(watchTransitions);
  await followCard(page, "/referenzen", "/referenzen/wohnkueche-in-eiche");
  await expect
    .poll(() => page.evaluate(() => window.transitionsStarted))
    .toBe(1);

  await page.goBack();
  await page.waitForURL("**/referenzen");
  await expect(
    page.locator('main a[href="/referenzen/wohnkueche-in-eiche"]').first(),
  ).toBeVisible();
  // React leaves the browser's history alone: no second transition.
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.transitionsStarted)).toBe(1);
});

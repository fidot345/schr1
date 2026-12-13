import { expect, type Locator } from "@playwright/test";

/*
 * The pictures drawn in code on the pages (CodeVisual): the drawing is an
 * SVG file of the site, /visuals/<motif>.<hash>.svg (src/lib/visual-files.ts),
 * shown with an img in a frame of the size of the photo it replaced.
 */

/** The address of the file of a drawing. */
export const DRAWING_SRC = /^\/visuals\/[a-z]+\.[0-9a-f]{10}\.svg$/;

/**
 * The picture that stands alone in scope: the one image there, the file of
 * its drawing with the caption from messages as alt text, loaded, in a
 * frame of the photo's size.
 */
export async function expectDrawing(scope: Locator, caption: string) {
  const image = scope.getByRole("img");
  await expect(image).toHaveCount(1);
  await expect(scope.locator("img")).toHaveCount(1);
  await expect(image).toHaveAttribute("alt", caption);
  await expect(image).toHaveAttribute("src", DRAWING_SRC);
  await image.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      image.evaluate(
        (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
      ),
    )
    .toBe(true);
  expect(
    await scope.locator(".visual-frame").evaluate((frame) => {
      const { width, height } = frame.getBoundingClientRect();
      return width > 300 && height > 200;
    }),
  ).toBe(true);
}

/**
 * The pictures of the cards in scope: decorative, hidden from assistive
 * technology with an empty alt, as the heading names each link; each frame
 * shows the file of its drawing.
 */
export async function expectCardDrawings(scope: Locator, count: number) {
  await expect(scope.getByRole("img")).toHaveCount(0);
  const frames = scope.locator('a > div.visual-frame[aria-hidden="true"]');
  await expect(frames).toHaveCount(count);
  await expect(scope.locator("img")).toHaveCount(count);
  for (const frame of await frames.all()) {
    const image = frame.locator("img");
    await expect(image).toHaveAttribute("alt", "");
    await expect(image).toHaveAttribute("src", DRAWING_SRC);
  }
}

/**
 * No photo in scope: every image there is the file of a drawing. The
 * drawings came in place of the photos (sessions D4–D6), so a page may
 * have images, but none from anywhere else.
 */
export async function expectOnlyDrawings(scope: Locator) {
  const sources = await scope
    .locator("img")
    .evaluateAll((images) =>
      images.map((image) => image.getAttribute("src") ?? ""),
    );
  expect(sources.filter((src) => !DRAWING_SRC.test(src))).toEqual([]);
}

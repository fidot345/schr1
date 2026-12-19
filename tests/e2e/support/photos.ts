import { expect, type Locator } from "@playwright/test";

/*
 * The photographs of the pages (src/components/ui/Photo.tsx, session 77:
 * they took the place of the drawings in code). Each is a file of our own
 * domain through next/image, says what it shows (its alt text from the
 * messages, Photos.<number>), and no photo stands twice on a page; a crop
 * of a photo of the page (a strip of details, data-crop) is a detail, not
 * a second photo, and says nothing to a screen reader.
 */

type PhotoAlts = Record<string, string>;

/** The numbers of the photos in scope, in order, crops left out. */
export const photoNumbers = (scope: Locator): Promise<number[]> =>
  scope
    .locator("[data-photo]:not([data-crop])")
    .evaluateAll((frames) =>
      frames.map((frame) => Number(frame.getAttribute("data-photo"))),
    );

/**
 * The photos in scope are `numbers`, in that order: each from our own
 * domain, loaded once scrolled to, saying what it shows; the crops say
 * nothing. No drawing in code is left.
 */
export async function expectPhotos(
  scope: Locator,
  numbers: number[],
  alts: PhotoAlts,
) {
  expect(await photoNumbers(scope)).toEqual(numbers);
  await expect(scope.locator('img[src^="/visuals/"]')).toHaveCount(0);
  await expect(scope.locator(".visual-frame")).toHaveCount(0);
  for (const frame of await scope.locator("[data-photo]").all()) {
    const image = frame.locator("img");
    const number = Number(await frame.getAttribute("data-photo"));
    const crop = (await frame.getAttribute("data-crop")) !== null;
    await expect(image).toHaveAttribute(
      "alt",
      crop ? "" : (alts[String(number).padStart(2, "0")] ?? "?"),
    );
    await expect(image).toHaveAttribute("src", /^\/_next\/image\?url=%2F_next/);
    await frame.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        image.evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
        ),
      )
      .toBe(true);
  }
}

/** No photo twice in scope (crops apart). */
export async function expectNoPhotoTwice(scope: Locator) {
  const numbers = await photoNumbers(scope);
  expect(numbers.length).toBeGreaterThan(0);
  expect(new Set(numbers).size, numbers.join(", ")).toBe(numbers.length);
}

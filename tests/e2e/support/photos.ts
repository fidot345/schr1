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

/** A place of a photo in scope: the photo whole, or a crop of it. */
export type PhotoPlace = {
  photo: number;
  crop: boolean;
  /** In a strip of details (DetailStrip, data-detail-strip). */
  strip: boolean;
};

/** Every place of a photo in scope, crops included, in order. */
export const photoPlaces = (scope: Locator): Promise<PhotoPlace[]> =>
  scope.locator("[data-photo]").evaluateAll((frames) =>
    frames.map((frame) => ({
      photo: Number(frame.getAttribute("data-photo")),
      crop: frame.hasAttribute("data-crop"),
      strip: frame.closest("[data-detail-strip]") !== null,
    })),
  );

/**
 * One source photo, one place in scope: a crop of a photo counts as the
 * photo itself (decision 13, session 78). The one exception is the strip
 * of details of a project page, which shows crops of the project's own
 * photo (B3, step 2): pass that photo's number as `ownCrops`.
 */
export async function expectNoPhotoTwice(scope: Locator, ownCrops?: number) {
  const places = await photoPlaces(scope);
  expect(places.length).toBeGreaterThan(0);
  const counted = places.filter(
    (place) => !(place.crop && place.strip && place.photo === ownCrops),
  );
  const numbers = counted.map((place) => place.photo);
  expect(new Set(numbers).size, numbers.join(", ")).toBe(numbers.length);
}

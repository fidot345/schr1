import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { PHOTOS } from "../../src/lib/photos";
import { watchConsole } from "./support/page-checks";
import { expectNoPhotoTwice, photoPlaces } from "./support/photos";
import { expect, type Page, test } from "./support/test";

/*
 * The pictures of the 15 pages (docs/upgrade-brief.md, B4). Until session
 * 78 the pictures drawn in code had tests of their own (the files of
 * /visuals/, the tilt, CodeVisual); they went with that code. What they
 * guarded that still matters is tested here, on every page, for the
 * photographs that took their place: the pictures are photographs of our
 * own domain and nothing drawn in code; each says what it shows; the first
 * of a page is fetched at once and first, every other one lazily; and the
 * files are AVIF or WebP of the right size, kept by the browser for good.
 * The only other pictures are the frames of the 3D scene.
 */

/** The 15 pages of docs/upgrade-brief.md, `<performance>`. */
const PAGES = [
  "/",
  "/en",
  "/leistungen",
  "/leistungen/kuechen",
  "/referenzen",
  "/referenzen/wohnkueche-in-eiche",
  "/ueber-uns",
  "/karriere",
  "/karriere/schreiner",
  "/karriere/danke",
  "/anfrage",
  "/anfrage/danke",
  "/kontakt",
  "/impressum",
  "/datenschutz",
] as const;

/**
 * The pages whose first screen has a photo — the home page's, a
 * PageIntro's, or the first card of a list page: that photo is fetched at
 * once and first (AGENTS.md rule 5). /anfrage has only a lazy photo beside
 * the form, the legal pages none.
 */
const FETCHED_FIRST = new Set<string>(
  PAGES.filter(
    (path) => !["/anfrage", "/impressum", "/datenschutz"].includes(path),
  ),
);

/** An image of the page, as the browser has it. */
type Picture = {
  /** The photo's number (data-photo), null when it is no photo. */
  photo: number | null;
  crop: boolean;
  /** A frame of the 3D scene (WardrobePicture, WardrobeStill). */
  scene: boolean;
  src: string;
  alt: string | null;
  loading: string | null;
  priority: string | null;
};

/** Every image of the page, in the order of the document. */
const picturesOf = (page: Page): Promise<Picture[]> =>
  page.locator("img").evaluateAll((images) =>
    images.map((image) => {
      const frame = image.closest("[data-photo]");
      return {
        photo: frame ? Number(frame.getAttribute("data-photo")) : null,
        crop: frame?.hasAttribute("data-crop") ?? false,
        scene: image.closest("[data-scene-picture]") !== null,
        src: image.getAttribute("src") ?? "",
        alt: image.getAttribute("alt"),
        loading: image.getAttribute("loading"),
        priority: image.getAttribute("fetchpriority"),
      };
    }),
  );

/** The address of a file the build made and our server optimizes. */
const OWN_FILE = /^\/_next\/image\?url=%2F_next%2Fstatic%2Fmedia%2F/;

for (const path of PAGES) {
  test(`${path}: its pictures are photographs of our own domain, the first fetched first, the rest lazily`, async ({
    page,
  }) => {
    const problems = watchConsole(page);
    await page.goto(path);
    const pictures = await picturesOf(page);

    // Nothing drawn in code: no file of /visuals/, no frame of a drawing.
    await expect(page.locator(".visual-frame")).toHaveCount(0);
    for (const picture of pictures) {
      expect(picture.src, "a picture that is neither photo nor scene").toMatch(
        OWN_FILE,
      );
      expect(picture.photo !== null || picture.scene, picture.src).toBe(true);
    }

    const photos = pictures.filter((picture) => picture.photo !== null);
    // Each says what it shows; a crop repeats its photo and says nothing.
    for (const photo of photos) {
      if (photo.crop) expect(photo.alt, `crop of ${photo.photo}`).toBe("");
      else expect(photo.alt?.trim(), `photo ${photo.photo}`).toBeTruthy();
    }

    // One photo is fetched first where the first screen has one, and it
    // is the page's first; the others wait until they come near
    // (AGENTS.md rule 5).
    const urgent = photos.filter((photo) => photo.priority === "high");
    expect(urgent.length, "photos fetched first").toBe(
      FETCHED_FIRST.has(path) ? 1 : 0,
    );
    if (urgent.length === 1) {
      expect(photos[0].priority).toBe("high");
      expect(photos[0].loading).not.toBe("lazy");
    }
    for (const photo of photos.slice(urgent.length)) {
      expect(photo.loading, `photo ${photo.photo}`).toBe("lazy");
      expect(photo.priority).toBeNull();
    }
    expect(problems).toEqual([]);
  });
}

for (const path of PAGES) {
  test(`${path}: one photo, one place — crops count as their photo`, async ({
    page,
  }) => {
    // Decision 13 (session 78): no source photo twice on a page, as a
    // whole or as a crop. The one exception is the strip of details of a
    // project page, made of crops of the project's own photo (B3, step 2);
    // the own photo is the one at the top.
    await page.goto(path);
    const places = await photoPlaces(page.locator("body"));
    const project = /^\/(en\/projects|referenzen)\/[^/]+$/.test(path);
    const own = project
      ? places.find((place) => !place.crop)?.photo
      : undefined;

    for (const place of places.filter((place) => place.crop)) {
      expect(project, `a crop of ${place.photo} outside a project page`).toBe(
        true,
      );
      expect(place.strip, `a crop of ${place.photo} outside the strip`).toBe(
        true,
      );
      expect(place.photo, "a crop of another photo than the project's").toBe(
        own,
      );
    }
    if (places.length > 0) await expectNoPhotoTwice(page.locator("body"), own);
  });
}

test("every page but the legal ones shows photographs", async ({ page }) => {
  const without: string[] = [];
  for (const path of PAGES) {
    await page.goto(path);
    if ((await page.locator("[data-photo]").count()) === 0) without.push(path);
  }
  expect(without).toEqual(["/impressum", "/datenschutz"]);
});

test("a photo's file is AVIF or WebP of our own server, as wide as asked, kept for good", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const sources = [
    ...new Set(
      (await picturesOf(page))
        .filter((picture) => picture.photo !== null)
        .map((picture) => picture.src),
    ),
  ];
  expect(sources.length).toBeGreaterThan(5);
  for (const src of sources) {
    const width = Number(new URL(src, "http://site").searchParams.get("w"));
    const response = await request.get(src, {
      headers: { accept: "image/avif,image/webp,*/*" },
    });
    expect(response.status(), src).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/avif");
    expect(response.headers()["cache-control"]).toMatch(
      /^public, max-age=\d{8,}, immutable$/,
    );
    const body = await response.body();
    expect(body.length, src).toBeGreaterThan(1000);
    // As wide as the address asks; never wider than the master, and the
    // narrowest master is 1706 px wide.
    const file = await sharp(body).metadata();
    expect(width).toBeGreaterThan(0);
    expect(file.width, src).toBeLessThanOrEqual(width);
    if (width <= 1706) expect(file.width, src).toBe(width);
    // Without AVIF the browser gets WebP.
    const webp = await request.get(src, {
      headers: { accept: "image/webp,*/*" },
    });
    expect(webp.headers()["content-type"]).toBe("image/webp");
  }
});

test("the build has no route and no file of the drawings in code", async ({
  request,
}) => {
  // Until session 78 the route /visuals/[file] served each motif as an
  // SVG file of its own (src/lib/visual-files.ts).
  const routes = JSON.parse(
    readFileSync(
      path.join(".next", "server", "app-paths-manifest.json"),
      "utf8",
    ),
  ) as Record<string, string>;
  expect(
    Object.keys(routes).filter((route) => route.includes("visuals")),
  ).toEqual([]);
  expect(existsSync(path.join(".next", "server", "app", "visuals"))).toBe(
    false,
  );
  for (const address of ["/visuals/werkbank.svg", "/visuals"]) {
    expect((await request.get(address)).status(), address).toBe(404);
  }
});

test("every photo the pages show is credited in the Impressum, with its photographer and its page", async ({
  page,
}) => {
  // docs/upgrade-brief.md, merge condition B: every photo the site uses is
  // credited in docs/credits.md (tests/unit/photos.test.ts) and in the
  // Bildnachweis of the Impressum.
  const shown = new Set<number>();
  for (const path of PAGES) {
    await page.goto(path);
    for (const place of await photoPlaces(page.locator("body"))) {
      shown.add(place.photo);
    }
  }
  expect(shown.size).toBeGreaterThan(15);

  await page.goto("/impressum");
  const credits = page.locator('section[aria-labelledby="bildnachweis-titel"]');
  await expect(credits.locator("h2")).toHaveText("Bildnachweis");
  const pages = await credits
    .locator(
      'a[href^="https://unsplash.com/photos/"], a[href^="https://www.pexels.com/photo/"]',
    )
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  for (const number of shown) {
    const entry = PHOTOS.find((photo) => photo.number === number);
    expect(entry, `photo ${number} in the registry`).toBeDefined();
    expect(pages, `photo ${number} credited`).toContain(entry?.page);
    await expect(
      credits.getByText(entry?.photographer ?? "?").first(),
    ).toBeVisible();
    if (entry?.uploader !== undefined) {
      // Photo 9: the one who posted it on Pexels (decision 17).
      await expect(
        credits.getByText(`eingestellt von ${entry.uploader}`),
      ).toBeVisible();
    }
  }
  // Both sources and both licences (decision 16: Pexels beside Unsplash).
  await expect(
    credits.locator('a[href="https://unsplash.com/license"]'),
  ).toHaveCount(1);
  await expect(
    credits.locator('a[href="https://www.pexels.com/license/"]'),
  ).toHaveCount(1);
  await expect(credits.getByRole("link", { name: "auf Pexels" })).toHaveCount(
    PHOTOS.filter((photo) => photo.source === "pexels").length,
  );
});

import { readdirSync, readFileSync, statSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  blockPhoto,
  DETAIL_PHOTOS,
  detailPhotoFor,
  PHOTO_BLOCKS,
  PHOTO_NUMBERS,
  PHOTOS,
  photoFor,
  photoOf,
  SPARE_PHOTOS,
  unsplashPage,
} from "@/lib/photos";
import { VISUAL_MOTIFS } from "@/lib/visuals";
import de from "../../messages/de.json";
import en from "../../messages/en.json";
import {
  EXTRA_CUTS,
  grade,
  LONG_SIDE,
  SOURCES,
  settingsFor,
} from "../../scripts/make-photos";
import { homePage, projects, services } from "../../seed/data";

/*
 * The photographs of the site, docs/photos.md and docs/upgrade-brief.md
 * (decision 7; B1, step 2): the registry that turns a `visual` key or a
 * block into a photo, the web masters in the repository and their credits.
 */

const MASTERS = "src/assets/photos";
/** The masters together, the session's message: 20 MB. */
const ALL_BYTES = 20 * 1024 * 1024;

const numbersOf = (photos: readonly ({ number: number } | null)[]) =>
  photos.map((photo) => photo?.number ?? null);

describe("the registry of photos", () => {
  it("has the 22 photos of the sheet, each once", () => {
    expect(PHOTOS.map((photo) => photo.number)).toEqual([...PHOTO_NUMBERS]);
    expect(PHOTO_NUMBERS).toHaveLength(22);
    expect(new Set(PHOTOS.map((photo) => photo.file)).size).toBe(22);
    expect(new Set(PHOTOS.map((photo) => photo.unsplashId)).size).toBe(22);
  });

  it("keeps the number of the sheet in every file name", () => {
    for (const photo of PHOTOS) {
      expect(photo.file).toMatch(
        new RegExp(`^${String(photo.number).padStart(2, "0")}-[a-z-]+\\.jpg$`),
      );
    }
  });

  it("gives the services photos 4 to 7 and the projects 8 to 13", () => {
    expect(
      numbersOf(
        (["kueche", "schrank", "tuer", "ausbau"] as const).map((key) =>
          photoFor("service", key),
        ),
      ),
    ).toEqual([4, 5, 6, 7]);
    expect(
      numbersOf(
        (
          [
            "kueche",
            "dachschraege",
            "garderobe",
            "tuer",
            "buecherwand",
            "badmoebel",
          ] as const
        ).map((key) => photoFor("project", key)),
      ),
    ).toEqual([8, 9, 10, 11, 12, 13]);
  });

  it("takes the photo of the other context for a key without one", () => {
    expect(photoFor("project", "schrank")?.number).toBe(5);
    expect(photoFor("project", "ausbau")?.number).toBe(7);
    expect(photoFor("service", "dachschraege")?.number).toBe(9);
    expect(photoFor("service", "garderobe")?.number).toBe(10);
    expect(photoFor("service", "buecherwand")?.number).toBe(12);
    expect(photoFor("service", "badmoebel")?.number).toBe(13);
  });

  it("has a photo for each of the nine keys in both contexts, and none without a key", () => {
    for (const key of VISUAL_MOTIFS) {
      expect(photoFor("service", key)).not.toBeNull();
      expect(photoFor("project", key)).not.toBeNull();
    }
    expect(photoFor("service", "werkbank")?.number).toBe(2);
    expect(photoFor("project", "werkbank")?.number).toBe(2);
    expect(photoFor("service", null)).toBeNull();
    expect(photoFor("project", null)).toBeNull();
  });

  it("gives the blocks and pages their photos by place", () => {
    expect(
      Object.fromEntries(
        PHOTO_BLOCKS.map((block) => [block, blockPhoto(block).number]),
      ),
    ).toEqual({
      homeHero: 1,
      homeAbout: 2,
      homeCareers: 3,
      homeProcess: 18,
      aboutIntro: 2,
      aboutWorkshop: 19,
      aboutDetail: 15,
      aboutHands: 16,
      careersIntro: 17,
      careersWorkshop: 18,
      job: 3,
      contact: 20,
      request: 16,
    });
  });

  it("closes the strip of the Altbau doors with the old door, the others with the oak corner", () => {
    expect(detailPhotoFor("tuer").number).toBe(14);
    expect(detailPhotoFor("kueche").number).toBe(15);
    expect(detailPhotoFor(null).number).toBe(15);
    expect(DETAIL_PHOTOS).toEqual([14, 15, 16]);
  });

  it("uses the spares for nothing", () => {
    const used = new Set([
      ...VISUAL_MOTIFS.flatMap((key) => [
        photoFor("service", key)?.number,
        photoFor("project", key)?.number,
      ]),
      ...PHOTO_BLOCKS.map((block) => blockPhoto(block).number),
      ...DETAIL_PHOTOS,
    ]);
    expect(SPARE_PHOTOS).toEqual([21, 22]);
    for (const spare of SPARE_PHOTOS) {
      expect(used.has(spare)).toBe(false);
    }
    // Every one of the 20 has a place.
    expect([...used].sort((a, b) => (a ?? 0) - (b ?? 0))).toEqual(
      PHOTO_NUMBERS.filter((number) => number <= 20),
    );
  });

  it("keeps the focus inside the picture", () => {
    for (const { focus } of PHOTOS) {
      for (const percent of focus) {
        expect(percent).toBeGreaterThanOrEqual(0);
        expect(percent).toBeLessThanOrEqual(100);
      }
    }
  });
});

describe("the photos of the seed", () => {
  it("gives no two projects and no two services the same photo", () => {
    const ofProjects = numbersOf(
      projects.map((project) => photoFor("project", project.visual)),
    );
    const ofServices = numbersOf(
      services.map((service) => photoFor("service", service.visual)),
    );
    expect(new Set(ofProjects).size).toBe(projects.length);
    expect(new Set(ofServices).size).toBe(services.length);
    expect(new Set(projects.map((project) => project.visual)).size).toBe(
      projects.length,
    );
  });

  it("shows no photo twice on the home page", () => {
    const featured = homePage.featuredProjects.map((slug) => {
      const project = projects.find((entry) => entry.text.de.slug === slug);
      expect(project).toBeDefined();
      return photoFor("project", project?.visual ?? null);
    });
    const onPage = numbersOf([
      blockPhoto("homeHero"),
      ...services.map((service) => photoFor("service", service.visual)),
      ...featured,
      blockPhoto("homeProcess"),
      blockPhoto("homeCareers"),
      blockPhoto("homeAbout"),
    ]);
    expect(onPage).not.toContain(null);
    expect(new Set(onPage).size).toBe(onPage.length);
  });
});

describe("the web masters", () => {
  const files = readdirSync(MASTERS).sort();

  it("are the 22 photos of the registry and the extra cuts, nothing else", () => {
    expect(files).toEqual(
      [
        ...PHOTOS.map((photo) => photo.file),
        ...EXTRA_CUTS.map((extra) => `${extra.name}.jpg`),
      ].sort(),
    );
  });

  it("have the size the registry says, the long side at most 2560 px", async () => {
    for (const photo of PHOTOS) {
      const { width, height, format } = await sharp(
        `${MASTERS}/${photo.file}`,
      ).metadata();
      expect([photo.file, width, height]).toEqual([
        photo.file,
        photo.width,
        photo.height,
      ]);
      expect(format).toBe("jpeg");
      expect(Math.max(photo.width, photo.height)).toBeLessThanOrEqual(
        LONG_SIDE,
      );
    }
    expect(LONG_SIDE).toBe(2560);
  });

  it("weigh at most 20 MB together", () => {
    const bytes = files.reduce(
      (sum, file) => sum + statSync(`${MASTERS}/${file}`).size,
      0,
    );
    expect(bytes).toBeLessThanOrEqual(ALL_BYTES);
  });

  it("are made by the script from the same list", () => {
    expect(SOURCES.map((source) => `${source.name}.jpg`)).toEqual(
      PHOTOS.map((photo) => photo.file),
    );
    expect(SOURCES.map((source) => source.scene)).toEqual(
      PHOTOS.map((photo) => photo.scene),
    );
    for (const extra of EXTRA_CUTS) {
      expect(PHOTO_NUMBERS).toContain(extra.of);
    }
  });

  it("are all imported in photo-files.ts", () => {
    const source = readFileSync("src/lib/photo-files.ts", "utf8");
    for (const file of files) {
      expect(source).toContain(`"@/assets/photos/${file}"`);
    }
  });

  it("are not in public/: the build serves them under a hashed name", () => {
    const publicFiles = readdirSync("public", { recursive: true }).map(String);
    for (const file of files) {
      expect(publicFiles.some((entry) => entry.endsWith(file))).toBe(false);
    }
  });

  it("leave the originals out of git", () => {
    expect(readFileSync(".gitignore", "utf8")).toMatch(
      /^\/photo-originals\/$/m,
    );
  });
});

describe("the grade of the series", () => {
  /** A flat picture of one colour, as raw RGB. */
  const flat = (rgb: readonly [number, number, number], pixels = 400) =>
    Uint8Array.from({ length: pixels * 3 }, (_, at) => rgb[at % 3]);

  it("leaves a workshop photo's light alone", () => {
    expect(settingsFor(flat([60, 40, 30]), { scene: "workshop" })).toEqual({
      gains: [1, 1, 1],
      gamma: 1,
    });
  });

  it("nudges a cool workshop photo by its fixed warmth only", () => {
    const { gains, gamma } = settingsFor(flat([40, 50, 60]), {
      scene: "workshop",
      warmth: 0.02,
    });
    expect(gains[0]).toBeCloseTo(1.02);
    expect(gains[2]).toBeCloseTo(0.97);
    expect(gamma).toBe(1);
  });

  it("moves the white of an interior toward the warm white, by a few percent at most", () => {
    // A bluish white wall.
    const { gains } = settingsFor(flat([225, 232, 244]), {
      scene: "interior",
    });
    expect(gains[0]).toBeGreaterThan(1);
    expect(gains[2]).toBeLessThan(1);
    for (const gain of gains) {
      expect(Math.abs(gain - 1)).toBeLessThanOrEqual(0.06 + 1e-9);
    }
  });

  it("never darkens an interior", () => {
    expect(
      settingsFor(flat([240, 240, 238]), { scene: "interior" }).gamma,
    ).toBe(1);
    const dim = settingsFor(flat([90, 90, 90]), { scene: "interior" }).gamma;
    expect(dim).toBeLessThan(1);
    expect(dim).toBeGreaterThanOrEqual(0.9);
  });

  it("quietens a loud colour and keeps wood and grey", () => {
    const spread = (rgb: readonly [number, number, number]) => {
      const pixels = flat(rgb, 1);
      grade(pixels, { gains: [1, 1, 1], gamma: 1 });
      return Math.max(...pixels) - Math.min(...pixels);
    };
    // A saturated blue loses a quarter of its colour, oak almost none.
    expect(spread([20, 90, 200])).toBeLessThan(180 * 0.8);
    expect(spread([190, 150, 105])).toBeGreaterThan(85 * 0.95);
    expect(spread([128, 128, 128])).toBe(0);
  });
});

describe("the credits and the alt texts", () => {
  const credits = readFileSync("docs/credits.md", "utf8");

  it("names every photo in docs/credits.md: file, photographer, page, licence", () => {
    for (const photo of PHOTOS) {
      const row = credits
        .split("\n")
        .find((line) => line.includes(`| ${photo.file} |`));
      expect(row, photo.file).toBeDefined();
      expect(row).toContain(photo.photographer);
      expect(row).toContain(`@${photo.handle}`);
      expect(row).toContain(unsplashPage(photo));
      expect(row).toContain("Unsplash License");
    }
  });

  it("has an alt text for every photo in both languages", () => {
    for (const number of PHOTO_NUMBERS) {
      const key = String(number).padStart(2, "0") as keyof typeof de.Photos;
      expect(de.Photos[key].length).toBeGreaterThan(20);
      expect(en.Photos[key].length).toBeGreaterThan(20);
      expect(en.Photos[key]).not.toBe(de.Photos[key]);
    }
    expect(Object.keys(de.Photos)).toHaveLength(22);
    expect(Object.keys(en.Photos)).toEqual(Object.keys(de.Photos));
    expect(photoOf(1).file).toBe("01-hero-hobel.jpg");
  });
});

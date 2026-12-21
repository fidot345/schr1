import type { VisualMotif } from "./visuals";

/*
 * The photographs of the site, docs/photos.md (Fedor's decision 7 in
 * docs/upgrade-brief.md): 20 photos and 2 spares, numbered as on Fedor's
 * sheet — from Unsplash and, since session 80 (decision 16: photos 7, 9
 * and 10), from Pexels. No JSX and no image imports here, so the list can
 * be tested and read by scripts; the files themselves are imported in
 * src/lib/photo-files.ts.
 *
 * The web masters are in src/assets/photos/, made from the originals by
 * scripts/make-photos.ts (crop, one common grade, at most 2560 px). Width
 * and height here are those of the master; tests/unit/photos.test.ts keeps
 * them in step with the files.
 *
 * Every page takes its photos from here (B2, B3); since session 78 they
 * are the only pictures of the site besides the frames of the 3D scene.
 */

export const PHOTO_NUMBERS = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22,
] as const;

export type PhotoNumber = (typeof PHOTO_NUMBERS)[number];

/** Where a photo comes from; each has its own licence (PHOTO_SOURCES). */
export type PhotoSource = "unsplash" | "pexels";

/** The name of a source, its licence and the page that states it. */
export const PHOTO_SOURCES = {
  unsplash: {
    name: "Unsplash",
    license: "Unsplash License",
    licensePage: "https://unsplash.com/license",
  },
  pexels: {
    name: "Pexels",
    license: "Pexels License",
    licensePage: "https://www.pexels.com/license/",
  },
} as const satisfies Record<
  PhotoSource,
  { name: string; license: string; licensePage: `https://${string}` }
>;

/** Who took a photo and where its page is. */
type Credit = {
  source: PhotoSource;
  photographer: string;
  /** The photographer's name on Unsplash, without the "@"; none on Pexels. */
  handle?: string;
  /**
   * Who posted the photo at its source, when that is someone other than
   * the photographer (decision 17: photo 9 is Danila Leonov's, posted on
   * Pexels by Alan).
   */
  uploader?: string;
  /** The photo's page at its source. */
  page: `https://${string}`;
};

export type Photo = Credit & {
  /** The number on Fedor's sheet and in the file name. */
  number: PhotoNumber;
  /** The master in src/assets/photos/. */
  file: string;
  /** The size of the master in pixels. */
  width: number;
  height: number;
  /**
   * What must stay in the picture when a frame of another shape cuts it:
   * `object-position` in percent, from the left and from the top.
   */
  focus: readonly [number, number];
  /**
   * Finished work in daylight goes on the light pages, the workshop on the
   * dark bands (`<concept>`, "Photographs staged like a magazine").
   */
  scene: "interior" | "workshop";
  /** The widest frame the photo may fill, in CSS pixels; none when any. */
  maxWidth?: number;
};

/** A photo of Unsplash: its page is https://unsplash.com/photos/<id>. */
const unsplash = (
  photographer: string,
  handle: string,
  id: string,
): Credit => ({
  source: "unsplash",
  photographer,
  handle,
  page: `https://unsplash.com/photos/${id}`,
});

/** A photo of Pexels: its page is https://www.pexels.com/photo/<slug>/. */
const pexels = (
  photographer: string,
  slug: string,
  uploader?: string,
): Credit => ({
  source: "pexels",
  photographer,
  ...(uploader === undefined ? {} : { uploader }),
  page: `https://www.pexels.com/photo/${slug}/`,
});

const photo = (
  number: PhotoNumber,
  file: string,
  size: readonly [number, number],
  focus: readonly [number, number],
  scene: Photo["scene"],
  credit: Credit,
  maxWidth?: number,
): Photo => ({
  number,
  file,
  width: size[0],
  height: size[1],
  focus,
  scene,
  ...(maxWidth ? { maxWidth } : {}),
  ...credit,
});

const bailey = (id: string) =>
  unsplash("Bailey Alexander", "baileyal3xander", id);
const pickawood = (id: string) => unsplash("Pickawood", "pickawood", id);

/** One entry per photo, in the order of the sheet. */
export const PHOTOS: readonly Photo[] = [
  photo(
    1,
    "01-hero-hobel.jpg",
    [2560, 1706],
    [62, 50],
    "workshop",
    bailey("NbdUuX9p2Kw"),
  ),
  photo(
    2,
    "02-werkbank-fenster.jpg",
    [2560, 1920],
    [50, 55],
    "workshop",
    unsplash("HENG YIN", "maple_yin", "KKY0GrQPqVo"),
  ),
  photo(
    3,
    "03-anreissen.jpg",
    [2560, 1706],
    [58, 42],
    "workshop",
    unsplash("Craft Kitties", "craftkitties", "GfYA6q5ESLI"),
  ),
  photo(
    4,
    "04-kueche-eiche-marmor.jpg",
    [2560, 2560],
    [55, 50],
    "interior",
    unsplash("Tile Merchant Ireland", "tilemerchant", "OppZg8nWH2M"),
  ),
  photo(
    5,
    "05-kommode-eiche.jpg",
    [2049, 2560],
    [50, 62],
    "interior",
    unsplash("Imani Bahati", "imani_bht", "UrQeWGobTnI"),
  ),
  photo(
    6,
    "06-lamellentuer.jpg",
    [1706, 2560],
    [50, 50],
    "interior",
    unsplash("Jonathan Borba", "jonathanborba", "fUSb6H6oeis"),
  ),
  /* Since session 80 (decision 16), as 9, 10, 12 and 13 below. */
  photo(
    7,
    "07-einbauwand-schreibtisch.jpg",
    [2560, 1708],
    [50, 50],
    "interior",
    pexels("Curtis Adams", "desk-and-shelves-in-room-in-house-24245782"),
  ),
  /*
   * The original is 3000 px wide: too small for the full width of a large
   * monitor (docs/photos.md), so half a page or a card at most.
   */
  photo(
    8,
    "08-wohnkueche.jpg",
    [2560, 1707],
    [50, 55],
    "interior",
    unsplash("Brad Chapman", "brad_chapman", "8fd0resdtBk"),
    960,
  ),
  /*
   * The file's own data name its author, Danila Leonov (© danilaleonov);
   * on Pexels the frame was posted by Alan (@albeg), whose name is written
   * in Cyrillic there. Both are credited in Latin letters, the only ones
   * the site's fonts carry (decision 17).
   */
  photo(
    9,
    "09-ankleide-dachschraege.jpg",
    [2560, 1707],
    [45, 60],
    "interior",
    pexels("Danila Leonov", "dressing-room-in-the-attic-20705883", "Alan"),
  ),
  photo(
    10,
    "10-garderobe-sitzbank.jpg",
    [2560, 1709],
    [36, 78],
    "interior",
    pexels("Max Vakhtbovych", "modern-entrance-hallway-in-apartment-6312075"),
  ),
  photo(
    11,
    "11-altbautuer-parkett.jpg",
    [1920, 2560],
    [50, 45],
    "interior",
    unsplash("Vienna Reyes", "viennachanges", "ZdBTkh7jHmg"),
  ),
  photo(
    12,
    "12-buecherwand-eiche.jpg",
    [2560, 1771],
    [40, 50],
    "interior",
    pickawood("JzrpTIuooFc"),
  ),
  photo(
    13,
    "13-waschtisch-wanne.jpg",
    [2560, 1707],
    [35, 80],
    "interior",
    unsplash("Point3D Commercial Imaging Ltd.", "3dottawa", "EHa4PenNKoY"),
  ),
  photo(
    14,
    "14-detail-alte-tuer.jpg",
    [2560, 1706],
    [60, 50],
    "interior",
    unsplash("Jorge Flores", "jorgeflores", "ojI3rhTqMLk"),
  ),
  photo(
    15,
    "15-detail-eiche.jpg",
    [2560, 1706],
    [60, 45],
    "interior",
    pickawood("6i90V1LjqyQ"),
  ),
  photo(
    16,
    "16-detail-oelen.jpg",
    [1920, 2560],
    [50, 45],
    "workshop",
    unsplash("Paulina Herpel", "paulinaherpel", "y54M7lMwfX0"),
  ),
  photo(
    17,
    "17-karriere-hobeln.jpg",
    [2560, 1707],
    [62, 62],
    "workshop",
    bailey("DfffcjQ106U"),
  ),
  photo(
    18,
    "18-werkzeugwand.jpg",
    [2560, 1845],
    [55, 50],
    "workshop",
    unsplash("Minh Đức", "meanduck", "WWLuyDP3t1U"),
  ),
  photo(
    19,
    "19-werkstatt-maschine.jpg",
    [2560, 2102],
    [62, 50],
    "workshop",
    pickawood("iEW3iKU9geI"),
  ),
  photo(
    20,
    "20-werkstattfenster.jpg",
    [2560, 1706],
    [40, 50],
    "workshop",
    unsplash("Ries Bosch", "ries_bosch", "rLHZqWi4gas"),
  ),
  photo(
    21,
    "21-reserve-esszimmer.jpg",
    [2560, 1576],
    [50, 50],
    "interior",
    pickawood("h2WbMAg56EM"),
  ),
  photo(
    22,
    "22-reserve-kueche.jpg",
    [2560, 1706],
    [50, 55],
    "interior",
    pickawood("oPcTFzIckGE"),
  ),
];

/** The photo with this number. */
export const photoOf = (number: PhotoNumber): Photo => {
  const found = PHOTOS.find((entry) => entry.number === number);
  if (!found) {
    throw new Error(`No photo ${number} in the registry`);
  }
  return found;
};

/** Where a `visual` key of Payload is shown: on a service or on a project. */
export type PhotoContext = "service" | "project";

/*
 * docs/photos.md, "How the site picks a photo": the `visual` select keeps
 * its nine keys, and the context decides which photo a key means. The
 * services have photos 4-7, the projects 8-13.
 */
const BY_CONTEXT: Record<
  PhotoContext,
  Partial<Record<VisualMotif, PhotoNumber>>
> = {
  service: { kueche: 4, schrank: 5, tuer: 6, ausbau: 7 },
  project: {
    kueche: 8,
    dachschraege: 9,
    garderobe: 10,
    tuer: 11,
    buecherwand: 12,
    badmoebel: 13,
  },
};

const OTHER: Record<PhotoContext, PhotoContext> = {
  service: "project",
  project: "service",
};

/*
 * "werkbank" has no photo in either context: the table gives the workbench
 * to the home page's blocks, by block. A service or a project that still
 * carries the key shows the workbench at the window (decisions.md,
 * session 73).
 */
const WORKBENCH: PhotoNumber = 2;

/**
 * The photo of a `visual` key in its context. A key without a photo there
 * takes the photo of the same key in the other context. Null when no key
 * is chosen.
 */
export const photoFor = (
  context: PhotoContext,
  visual: VisualMotif | null,
): Photo | null => {
  if (visual === null) {
    return null;
  }
  return photoOf(
    BY_CONTEXT[context][visual] ??
      BY_CONTEXT[OTHER[context]][visual] ??
      WORKBENCH,
  );
};

/*
 * Blocks and pages that get their photo by place, whatever a `visual` key
 * says (docs/photos.md). The thank-you pages and the 404 may show a small
 * detail (15 or 16) or nothing; Impressum and Datenschutz show none.
 */
const BY_BLOCK = {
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
} as const satisfies Record<string, PhotoNumber>;

export type PhotoBlock = keyof typeof BY_BLOCK;

export const PHOTO_BLOCKS = Object.keys(BY_BLOCK) as PhotoBlock[];

/** The photo of a block or a page that is not picked by a `visual` key. */
export const blockPhoto = (block: PhotoBlock): Photo =>
  photoOf(BY_BLOCK[block]);

/** The detail photos 14-16, for the strips of details. */
export const DETAIL_PHOTOS: readonly PhotoNumber[] = [14, 15, 16];

/**
 * The detail photo that closes a project's strip of details: the old door
 * for the doors of the Altbau, the corner of an oak cabinet for the rest.
 */
export const detailPhotoFor = (visual: VisualMotif | null): Photo =>
  photoOf(visual === "tuer" ? 14 : 15);

/** A detail of a photo: enlarged `zoom` times around `focus` (percent). */
export type Crop = { zoom: number; focus: readonly [number, number] };

/*
 * Two details of each project photo for the strip of a project page
 * (docs/upgrade-brief.md, B3 step 2: "crops of its own photo"), chosen on
 * the masters (session 77; 9, 10, 12 and 13 anew in session 80): the wood,
 * the joints, the handles — what a joiner would show close. Not the socket
 * between the taps of photo 13.
 */
const DETAIL_CROPS: Partial<Record<PhotoNumber, readonly [Crop, Crop]>> = {
  8: [
    { zoom: 2.5, focus: [15, 72] },
    { zoom: 2.8, focus: [62, 18] },
  ],
  9: [
    { zoom: 2.4, focus: [28, 74] },
    { zoom: 3, focus: [72, 58] },
  ],
  10: [
    { zoom: 2.4, focus: [34, 86] },
    { zoom: 3, focus: [36, 28] },
  ],
  11: [
    { zoom: 2.6, focus: [48, 58] },
    { zoom: 2.6, focus: [55, 94] },
  ],
  12: [
    { zoom: 2.6, focus: [46, 30] },
    { zoom: 2.8, focus: [14, 14] },
  ],
  13: [
    { zoom: 2.4, focus: [30, 82] },
    { zoom: 3, focus: [47, 52] },
  ],
};

/** The two details of a photo for a strip, none when it has none. */
export const detailCropsOf = (entry: Photo): readonly Crop[] =>
  DETAIL_CROPS[entry.number] ?? [];

/** Only when a layout needs one more photo or one of the 20 fails. */
export const SPARE_PHOTOS: readonly PhotoNumber[] = [21, 22];

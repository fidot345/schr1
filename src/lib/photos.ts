import type { VisualMotif } from "./visuals";

/*
 * The photographs of the site, docs/photos.md (Fedor's decision 7 in
 * docs/upgrade-brief.md): 20 photos and 2 spares from Unsplash, numbered as
 * on Fedor's sheet. No JSX and no image imports here, so the list can be
 * tested and read by scripts; the files themselves are imported in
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

export type Photo = {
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
  photographer: string;
  /** The photographer's name on Unsplash, without the "@". */
  handle: string;
  /** The photo's page is https://unsplash.com/photos/<id>. */
  unsplashId: string;
};

const photo = (
  number: PhotoNumber,
  file: string,
  size: readonly [number, number],
  focus: readonly [number, number],
  scene: Photo["scene"],
  credit: readonly [string, string, string],
  maxWidth?: number,
): Photo => ({
  number,
  file,
  width: size[0],
  height: size[1],
  focus,
  scene,
  ...(maxWidth ? { maxWidth } : {}),
  photographer: credit[0],
  handle: credit[1],
  unsplashId: credit[2],
});

const BAILEY = ["Bailey Alexander", "baileyal3xander"] as const;
const PICKAWOOD = ["Pickawood", "pickawood"] as const;

/** One entry per photo, in the order of the sheet. */
export const PHOTOS: readonly Photo[] = [
  photo(1, "01-hero-hobel.jpg", [2560, 1706], [62, 50], "workshop", [
    ...BAILEY,
    "NbdUuX9p2Kw",
  ]),
  photo(2, "02-werkbank-fenster.jpg", [2560, 1920], [50, 55], "workshop", [
    "HENG YIN",
    "maple_yin",
    "KKY0GrQPqVo",
  ]),
  photo(3, "03-anreissen.jpg", [2560, 1706], [58, 42], "workshop", [
    "Craft Kitties",
    "craftkitties",
    "GfYA6q5ESLI",
  ]),
  photo(4, "04-kueche-eiche-marmor.jpg", [2560, 2560], [55, 50], "interior", [
    "Tile Merchant Ireland",
    "tilemerchant",
    "OppZg8nWH2M",
  ]),
  photo(5, "05-kommode-eiche.jpg", [2049, 2560], [50, 62], "interior", [
    "Imani Bahati",
    "imani_bht",
    "UrQeWGobTnI",
  ]),
  photo(6, "06-lamellentuer.jpg", [1706, 2560], [50, 50], "interior", [
    "Jonathan Borba",
    "jonathanborba",
    "fUSb6H6oeis",
  ]),
  photo(7, "07-regalwand-tuer.jpg", [2560, 1482], [50, 45], "interior", [
    ...PICKAWOOD,
    "GN9JhLPw3ow",
  ]),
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
    ["Brad Chapman", "brad_chapman", "8fd0resdtBk"],
    960,
  ),
  photo(9, "09-dachschraege.jpg", [2560, 1707], [58, 58], "interior", [
    ...PICKAWOOD,
    "5n2LgleNsaw",
  ]),
  photo(10, "10-garderobe.jpg", [2560, 1706], [42, 50], "interior", [
    ...PICKAWOOD,
    "O3ZeDMslEJw",
  ]),
  photo(11, "11-altbautuer-parkett.jpg", [1920, 2560], [50, 45], "interior", [
    "Vienna Reyes",
    "viennachanges",
    "ZdBTkh7jHmg",
  ]),
  photo(12, "12-buecherwand.jpg", [2560, 1706], [66, 50], "interior", [
    "Lotus Design N Print",
    "lotusdnp",
    "1ziCzV6X6dU",
  ]),
  photo(13, "13-badmoebel.jpg", [2560, 1798], [30, 55], "interior", [
    ...PICKAWOOD,
    "DQJCaypBrcE",
  ]),
  photo(14, "14-detail-alte-tuer.jpg", [2560, 1706], [60, 50], "interior", [
    "Jorge Flores",
    "jorgeflores",
    "ojI3rhTqMLk",
  ]),
  photo(15, "15-detail-eiche.jpg", [2560, 1706], [60, 45], "interior", [
    ...PICKAWOOD,
    "6i90V1LjqyQ",
  ]),
  photo(16, "16-detail-oelen.jpg", [1920, 2560], [50, 45], "workshop", [
    "Paulina Herpel",
    "paulinaherpel",
    "y54M7lMwfX0",
  ]),
  photo(17, "17-karriere-hobeln.jpg", [2560, 1707], [62, 62], "workshop", [
    ...BAILEY,
    "DfffcjQ106U",
  ]),
  photo(18, "18-werkzeugwand.jpg", [2560, 1845], [55, 50], "workshop", [
    "Minh Đức",
    "meanduck",
    "WWLuyDP3t1U",
  ]),
  photo(19, "19-werkstatt-maschine.jpg", [2560, 2102], [62, 50], "workshop", [
    ...PICKAWOOD,
    "iEW3iKU9geI",
  ]),
  photo(20, "20-werkstattfenster.jpg", [2560, 1706], [40, 50], "workshop", [
    "Ries Bosch",
    "ries_bosch",
    "rLHZqWi4gas",
  ]),
  photo(21, "21-reserve-esszimmer.jpg", [2560, 1576], [50, 50], "interior", [
    ...PICKAWOOD,
    "h2WbMAg56EM",
  ]),
  photo(22, "22-reserve-kueche.jpg", [2560, 1706], [50, 55], "interior", [
    ...PICKAWOOD,
    "oPcTFzIckGE",
  ]),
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
 * the masters (session 77): the wood, the joints, the handles — what a
 * joiner would show close. Not the bag with a pattern on photo 10.
 */
const DETAIL_CROPS: Partial<Record<PhotoNumber, readonly [Crop, Crop]>> = {
  8: [
    { zoom: 2.5, focus: [15, 72] },
    { zoom: 2.8, focus: [62, 18] },
  ],
  9: [
    { zoom: 2.4, focus: [62, 66] },
    { zoom: 3, focus: [80, 54] },
  ],
  10: [
    { zoom: 3.2, focus: [82, 20] },
    { zoom: 2.6, focus: [82, 84] },
  ],
  11: [
    { zoom: 2.6, focus: [48, 58] },
    { zoom: 2.6, focus: [55, 94] },
  ],
  12: [
    { zoom: 2.6, focus: [72, 40] },
    { zoom: 2.4, focus: [62, 62] },
  ],
  13: [
    { zoom: 2.4, focus: [40, 55] },
    { zoom: 3, focus: [33, 80] },
  ],
};

/** The two details of a photo for a strip, none when it has none. */
export const detailCropsOf = (entry: Photo): readonly Crop[] =>
  DETAIL_CROPS[entry.number] ?? [];

/** Only when a layout needs one more photo or one of the 20 fails. */
export const SPARE_PHOTOS: readonly PhotoNumber[] = [21, 22];

/** The photo's page on Unsplash, for the credits. */
export const unsplashPage = (entry: Photo): `https://${string}` =>
  `https://unsplash.com/photos/${entry.unsplashId}`;

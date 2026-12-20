/*
 * Makes the web masters of the site's photographs, docs/photos.md and
 * docs/upgrade-brief.md, B1 step 2:
 *
 *   node scripts/make-photos.ts              masters from the originals
 *   node scripts/make-photos.ts --download   fetch the originals that are missing first
 *   node scripts/make-photos.ts --plain DIR  also write every master without the grade into DIR
 *
 * The originals come from Unsplash (photo-originals/, ignored by git); the
 * masters go to src/assets/photos/ and are committed. Not part of the
 * build: run it after a change here and commit the files.
 *
 * A master is the original
 *   1. cut where the notes of docs/photos.md ask for it (a face, a brand
 *      name, a sticker), and nowhere else: the frame of each place cuts the
 *      master further with `object-fit` around the focus of src/lib/photos.ts;
 *   2. scaled so that its long side is at most 2560 px;
 *   3. graded with one light recipe for the whole series (grade() below);
 *   4. saved as a JPEG of quality 90. next/image makes the AVIF and WebP
 *      sizes of the pages from it.
 */

import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const ORIGINALS = path.join(ROOT, "photo-originals");
export const MASTERS = path.join(ROOT, "src", "assets", "photos");

/** The long side of a master. */
export const LONG_SIDE = 2560;
export const JPEG_QUALITY = 90;

/** A part of the original, in fractions of its width and height. */
type Crop = { left: number; top: number; right: number; bottom: number };

type Source = {
  number: number;
  /** The file name without ".jpg", the same for the original and the master. */
  name: string;
  /** `photo-<image>` on images.unsplash.com. */
  image: string;
  /** The Imgix size of the download, docs/photos.md "Download". */
  size: "w=3200" | "h=3200" | "";
  /** Interiors are balanced to a warm white and kept light; the workshop is left warm and dark. */
  scene: "interior" | "workshop";
  crop?: Crop;
  /**
   * A nudge of the colour temperature for a workshop photo that leans
   * cool: 0.02 is two percent more red and three percent less blue.
   */
  warmth?: number;
};

export const SOURCES: readonly Source[] = [
  {
    number: 1,
    name: "01-hero-hobel",
    image: "1631396327481-661e938ae313",
    size: "w=3200",
    scene: "workshop",
  },
  {
    number: 2,
    name: "02-werkbank-fenster",
    image: "1788296817269-8df0458ab799",
    size: "w=3200",
    scene: "workshop",
  },
  {
    number: 3,
    name: "03-anreissen",
    image: "1659930087003-2d64e33181f7",
    size: "w=3200",
    scene: "workshop",
  },
  {
    number: 4,
    name: "04-kueche-eiche-marmor",
    image: "1701422054542-4a160a0c459c",
    size: "w=3200",
    scene: "interior",
  },
  {
    number: 5,
    name: "05-kommode-eiche",
    image: "1767963758785-b9def36c13e3",
    size: "h=3200",
    scene: "interior",
  },
  {
    number: 6,
    name: "06-lamellentuer",
    image: "1634822930432-0594057fdff2",
    size: "h=3200",
    scene: "interior",
  },
  {
    number: 7,
    name: "07-regalwand-tuer",
    image: "1594026112499-ac6e20b2c480",
    size: "w=3200",
    scene: "interior",
  },
  {
    number: 8,
    name: "08-wohnkueche",
    image: "1666003449012-61951d621555",
    size: "",
    scene: "interior",
  },
  {
    number: 9,
    name: "09-dachschraege",
    image: "1593498208655-b1f7ddabaffa",
    size: "w=3200",
    scene: "interior",
  },
  /*
   * The whole frame: the wardrobe fills its height, and the bag with the
   * pattern stands in the middle of it, so no cut takes the bag out and
   * keeps the wardrobe. A place that shows the photo large takes the upper
   * half instead ("10-garderobe-oben" in EXTRA_CUTS below).
   */
  {
    number: 10,
    name: "10-garderobe",
    image: "1683181181300-44c0c991a2cf",
    size: "w=3200",
    scene: "interior",
  },
  {
    number: 11,
    name: "11-altbautuer-parkett",
    image: "1561111283-8eff0e921cf6",
    size: "",
    scene: "interior",
  },
  {
    number: 12,
    name: "12-buecherwand",
    image: "1641910531704-c64ea00273c2",
    size: "w=3200",
    scene: "interior",
  },
  {
    number: 13,
    name: "13-badmoebel",
    image: "1593069384905-41d812985992",
    size: "w=3200",
    scene: "interior",
  },
  {
    number: 14,
    name: "14-detail-alte-tuer",
    image: "1542354642-233af003db87",
    size: "w=3200",
    scene: "interior",
  },
  {
    number: 15,
    name: "15-detail-eiche",
    image: "1613136127005-f78d53a4a4aa",
    size: "w=3200",
    scene: "interior",
  },
  {
    number: 16,
    name: "16-detail-oelen",
    image: "1712171984530-e25a4aaa46dd",
    size: "h=3200",
    scene: "workshop",
  },
  /* No faces: the chin at the top edge is cut off, the same shape kept. */
  {
    number: 17,
    name: "17-karriere-hobeln",
    image: "1631396326838-de37e5f8bcbc",
    size: "w=3200",
    scene: "workshop",
    crop: { left: 0.07, top: 0.07, right: 1, bottom: 1 },
    warmth: 0.02,
  },
  /* The red speed square in the top left corner is cut off with the left edge. */
  {
    number: 18,
    name: "18-werkzeugwand",
    image: "1761544775659-aaa6fa2e5b3d",
    size: "w=3200",
    scene: "workshop",
    crop: { left: 0.075, top: 0, right: 1, bottom: 1 },
    warmth: 0.03,
  },
  /*
   * The upright sign "striebig" on the saw is cut off with the right
   * edge; the small yellow plate above the man stays, some 90 px wide.
   */
  {
    number: 19,
    name: "19-werkstatt-maschine",
    image: "1620388639854-6e23776162f0",
    size: "w=3200",
    scene: "workshop",
    crop: { left: 0, top: 0, right: 0.812, bottom: 1 },
  },
  {
    number: 20,
    name: "20-werkstattfenster",
    image: "1784037988217-ba73d7ddc83d",
    size: "w=3200",
    scene: "workshop",
  },
  {
    number: 21,
    name: "21-reserve-esszimmer",
    image: "1599643332904-ddc6060f3289",
    size: "w=3200",
    scene: "interior",
  },
  {
    number: 22,
    name: "22-reserve-kueche",
    image: "1593068658336-4588efd97854",
    size: "w=3200",
    scene: "interior",
  },
];

/*
 * A second cut of a photo for a place the master does not suit. Photo 10:
 * the upper doors with their oak handles and the niche with the mirrors,
 * without the shelf of bags (docs/photos.md: "crop out the bag with a
 * recognisable pattern where the layout allows").
 */
export const EXTRA_CUTS: readonly { name: string; of: number; crop: Crop }[] = [
  {
    name: "10-garderobe-oben",
    of: 10,
    crop: { left: 0.13, top: 0, right: 0.73, bottom: 0.515 },
  },
];

/* ---------- the grade ---------- */

/*
 * One light recipe for the series, docs/photos.md "Rules for every photo":
 * white balance toward a warm neutral, interiors light, the workshop warm
 * and dark, nothing that looks like a filter.
 *
 * 1. Interiors: the white of the picture (its bright, nearly colourless
 *    pixels: walls, fronts, tiles) is moved most of the way to one warm
 *    white, the colour of the site's paper. A photo without such pixels is
 *    left alone. The gains are small and capped.
 * 2. Interiors: the middle tones are lifted or lowered a little toward one
 *    common brightness, so that no room of the series looks dim next to
 *    its neighbour.
 * 3. Workshop: no white balance (its warmth is the light of the place) and
 *    no brightening. A photo that leans cool gets a small fixed nudge.
 * 4. All: loud colours are quietened, the more the louder (a blue sofa, a
 *    red rug, the lawn behind a window); wood, walls and skin stay as
 *    they are.
 */

/** The warm white: the hue of the paper (#F6F4EF), as linear-light ratios to green. */
const WARM_WHITE = { red: 1.018, blue: 0.954 };
/** How far the white of an interior moves toward the warm white. */
const BALANCE = 0.6;
/** No gain changes a channel by more than this. */
const GAIN_LIMIT = 0.06;
/** The median brightness interiors are moved toward (0-1, as displayed). */
const INTERIOR_MEDIAN = 0.62;
/** How far, and the most the gamma may change. */
const LIFT = 0.4;
const GAMMA_LIMIT = 0.1;
/** Saturation is kept below this point and reduced above it. */
const LOUD_FROM = 0.5;
const LOUD_TO = 0.92;
/** The most that is taken from the loudest colour, and the little taken from all. */
const QUIETEN = 0.26;
const BASE_SATURATION = 0.97;

const toLinear = Float32Array.from({ length: 256 }, (_, value) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

const fromLinear = (linear: number): number => {
  const c = Math.min(1, Math.max(0, linear));
  return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
};

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

const smoothstep = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

export type GradeSettings = {
  /** Linear-light gains of red, green and blue. */
  gains: readonly [number, number, number];
  /** Applied to the displayed value: below 1 lifts the middle tones. */
  gamma: number;
};

/** Reads the picture and decides its gains and gamma. */
export const settingsFor = (
  pixels: Uint8Array | Buffer,
  source: Pick<Source, "scene" | "warmth">,
): GradeSettings => {
  const lumas: number[] = [];
  const step = 3 * 16;
  for (let at = 0; at + 2 < pixels.length; at += step) {
    lumas.push(
      (0.2126 * pixels[at] +
        0.7152 * pixels[at + 1] +
        0.0722 * pixels[at + 2]) /
        255,
    );
  }
  const sorted = [...lumas].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] ?? 0.5;

  if (source.scene === "workshop") {
    const warmth = source.warmth ?? 0;
    return { gains: [1 + warmth, 1, 1 - warmth * 1.5], gamma: 1 };
  }

  /* The white of the room: the brightest tenth, where it has little colour. */
  const bright = sorted[Math.floor(sorted.length * 0.9)] ?? 1;
  let red = 0;
  let green = 0;
  let blue = 0;
  let count = 0;
  for (let at = 0; at + 2 < pixels.length; at += step) {
    const r = pixels[at];
    const g = pixels[at + 1];
    const b = pixels[at + 2];
    const high = Math.max(r, g, b);
    const low = Math.min(r, g, b);
    const luma = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    // Blown highlights say nothing about the light.
    if (luma < bright || high >= 250 || (high - low) / high > 0.14) continue;
    red += toLinear[r];
    green += toLinear[g];
    blue += toLinear[b];
    count++;
  }
  let gains: [number, number, number] = [1, 1, 1];
  if (count >= lumas.length * 0.01 && green > 0) {
    const gain = (target: number, measured: number) =>
      clamp(
        1 + BALANCE * (target / measured - 1),
        1 - GAIN_LIMIT,
        1 + GAIN_LIMIT,
      );
    gains = [
      gain(WARM_WHITE.red, red / green),
      1,
      gain(WARM_WHITE.blue, blue / green),
    ];
  }

  /* median ** gamma = target, taken part of the way. */
  const wanted =
    Math.log(INTERIOR_MEDIAN) / Math.log(clamp(median, 0.05, 0.95));
  /* Only ever lighter: a room of white walls is bright by right. */
  const gamma = clamp(1 + LIFT * (wanted - 1), 1 - GAMMA_LIMIT, 1);

  return { gains, gamma };
};

/** Grades raw RGB pixels in place. */
export const grade = (
  pixels: Uint8Array | Buffer,
  { gains, gamma }: GradeSettings,
): void => {
  /* Gains in linear light, then the gamma: one table per channel. */
  const tables = gains.map((gain) =>
    Float32Array.from({ length: 256 }, (_, value) => {
      const shown = fromLinear(toLinear[value] * gain);
      return gamma === 1 ? shown : shown ** gamma;
    }),
  );

  for (let at = 0; at + 2 < pixels.length; at += 3) {
    let r = tables[0][pixels[at]];
    let g = tables[1][pixels[at + 1]];
    let b = tables[2][pixels[at + 2]];

    const high = Math.max(r, g, b);
    const low = Math.min(r, g, b);
    const saturation = high > 0 ? (high - low) / high : 0;
    const keep =
      BASE_SATURATION - QUIETEN * smoothstep(LOUD_FROM, LOUD_TO, saturation);
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    r = luma + (r - luma) * keep;
    g = luma + (g - luma) * keep;
    b = luma + (b - luma) * keep;

    pixels[at] = Math.round(clamp(r, 0, 1) * 255);
    pixels[at + 1] = Math.round(clamp(g, 0, 1) * 255);
    pixels[at + 2] = Math.round(clamp(b, 0, 1) * 255);
  }
};

/* ---------- the files ---------- */

const originalOf = (source: Source) =>
  path.join(ORIGINALS, `${source.name}.jpg`);

const urlOf = (source: Source) =>
  `https://images.unsplash.com/photo-${source.image}?fm=jpg&q=90${
    source.size ? `&${source.size}` : ""
  }`;

async function download(source: Source): Promise<void> {
  const response = await fetch(urlOf(source));
  if (!response.ok) {
    throw new Error(`Photo ${source.number}: ${response.status}`);
  }
  await writeFile(
    originalOf(source),
    Buffer.from(await response.arrayBuffer()),
  );
}

type Cut = { pixels: Buffer; width: number; height: number };

/** The original cut and scaled, as raw RGB. */
async function cut(source: Source, crop: Crop | undefined): Promise<Cut> {
  const original = sharp(originalOf(source));
  const { width, height } = await original.metadata();
  if (!width || !height) {
    throw new Error(`Photo ${source.number}: no size`);
  }
  const area = crop ?? { left: 0, top: 0, right: 1, bottom: 1 };
  const left = Math.round(area.left * width);
  const top = Math.round(area.top * height);
  const { data, info } = await original
    .extract({
      left,
      top,
      width: Math.round(area.right * width) - left,
      height: Math.round(area.bottom * height) - top,
    })
    .resize({
      width: LONG_SIDE,
      height: LONG_SIDE,
      fit: "inside",
      withoutEnlargement: true,
    })
    .toColourspace("srgb")
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return { pixels: data, width: info.width, height: info.height };
}

const save = ({ pixels, width, height }: Cut, file: string) =>
  sharp(pixels, { raw: { width, height, channels: 3 } })
    .jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
    .toFile(file);

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const plainAt = args.indexOf("--plain");
  const plainDir = plainAt >= 0 ? path.resolve(args[plainAt + 1]) : null;

  await mkdir(ORIGINALS, { recursive: true });
  await mkdir(MASTERS, { recursive: true });
  if (plainDir) await mkdir(plainDir, { recursive: true });

  let bytes = 0;
  const jobs = [
    ...SOURCES.map((source) => ({
      source,
      name: source.name,
      crop: source.crop,
    })),
    ...EXTRA_CUTS.map((extra) => {
      const source = SOURCES.find((entry) => entry.number === extra.of);
      if (!source) throw new Error(`No photo ${extra.of}`);
      return { source, name: extra.name, crop: extra.crop };
    }),
  ];

  for (const { source, name, crop } of jobs) {
    if (!existsSync(originalOf(source))) {
      if (!args.includes("--download")) {
        throw new Error(
          `${originalOf(source)} is missing: run with --download`,
        );
      }
      await download(source);
    }
    const picture = await cut(source, crop);
    if (plainDir) await save(picture, path.join(plainDir, `${name}.jpg`));
    const settings = settingsFor(picture.pixels, source);
    grade(picture.pixels, settings);
    const { size } = await save(picture, path.join(MASTERS, `${name}.jpg`));
    bytes += size;
    console.log(
      `${name}: ${picture.width}×${picture.height}, ${Math.round(size / 1024)} KB, gains ${settings.gains
        .map((gain) => gain.toFixed(3))
        .join(" ")}, gamma ${settings.gamma.toFixed(3)}`,
    );
  }
  console.log(`All masters: ${(bytes / 1024 / 1024).toFixed(2)} MB`);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await main();
}

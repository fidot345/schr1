import type { StaticImageData } from "next/image";
import photo01 from "@/assets/photos/01-hero-hobel.jpg";
import photo02 from "@/assets/photos/02-werkbank-fenster.jpg";
import photo03 from "@/assets/photos/03-anreissen.jpg";
import photo04 from "@/assets/photos/04-kueche-eiche-marmor.jpg";
import photo05 from "@/assets/photos/05-kommode-eiche.jpg";
import photo06 from "@/assets/photos/06-lamellentuer.jpg";
import photo07 from "@/assets/photos/07-regalwand-tuer.jpg";
import photo08 from "@/assets/photos/08-wohnkueche.jpg";
import photo09 from "@/assets/photos/09-dachschraege.jpg";
import photo10 from "@/assets/photos/10-garderobe.jpg";
import garderobeOben from "@/assets/photos/10-garderobe-oben.jpg";
import photo11 from "@/assets/photos/11-altbautuer-parkett.jpg";
import photo12 from "@/assets/photos/12-buecherwand.jpg";
import photo13 from "@/assets/photos/13-badmoebel.jpg";
import photo14 from "@/assets/photos/14-detail-alte-tuer.jpg";
import photo15 from "@/assets/photos/15-detail-eiche.jpg";
import photo16 from "@/assets/photos/16-detail-oelen.jpg";
import photo17 from "@/assets/photos/17-karriere-hobeln.jpg";
import photo18 from "@/assets/photos/18-werkzeugwand.jpg";
import photo19 from "@/assets/photos/19-werkstatt-maschine.jpg";
import photo20 from "@/assets/photos/20-werkstattfenster.jpg";
import photo21 from "@/assets/photos/21-reserve-esszimmer.jpg";
import photo22 from "@/assets/photos/22-reserve-kueche.jpg";
import type { Photo, PhotoNumber } from "./photos";

/*
 * The files of the photographs in src/lib/photos.ts, as static imports:
 * next/image gets the width, the height and a blur placeholder from each,
 * and the build puts the file under /_next/static/media/ with a hash in
 * its name, so every photo is served from our own domain (AGENTS.md
 * rule 6).
 *
 * For server components only: a client component that imports this file
 * would carry the 23 placeholders in its JavaScript.
 */
const FILES: Record<PhotoNumber, StaticImageData> = {
  1: photo01,
  2: photo02,
  3: photo03,
  4: photo04,
  5: photo05,
  6: photo06,
  7: photo07,
  8: photo08,
  9: photo09,
  10: photo10,
  11: photo11,
  12: photo12,
  13: photo13,
  14: photo14,
  15: photo15,
  16: photo16,
  17: photo17,
  18: photo18,
  19: photo19,
  20: photo20,
  21: photo21,
  22: photo22,
};

/** The file of a photo of the registry, for next/image. */
export const photoFile = (photo: Photo): StaticImageData => FILES[photo.number];

/**
 * Photo 10 without the shelf of bags: the upper doors with their oak
 * handles and the niche. For a place that shows the wardrobe large
 * (docs/photos.md: "crop out the bag with a recognisable pattern where the
 * layout allows").
 */
export const WARDROBE_UPPER: StaticImageData = garderobeOben;

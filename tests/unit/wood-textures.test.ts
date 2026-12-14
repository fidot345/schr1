import { statSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { TILE } from "@/components/wardrobe/grain";
import { TEXTURE_CEILING, woodFiles } from "@/components/wardrobe/quality";
import {
  TILE as DRAWN_TILE,
  emptySample,
  MAX_BYTES,
  oakPlan,
  random,
  render,
  SEED,
  SIZES,
  sampleBirch,
  sampleOak,
} from "../../scripts/generate-wood";

/*
 * The wood of the 3D wardrobe, drawn in code by scripts/generate-wood.ts
 * (BRIEF.md section 4 "Материалы и свет", Maxon, session 64): the same seed
 * gives the same wood, it tiles without a seam, it is laid on the boards in
 * the tiles it was drawn for, and the files stay light: at most 600 KB a
 * file and 1.5 MB a set on a computer, 200 KB a file and 500 KB a set on a
 * phone ("Скорость").
 */

const SET_BYTES = { "2k": 1.5 * 1024 * 1024, "1k": 500 * 1024 } as const;

const fileOf = (url: string) => `public${url}`;

describe("the drawing of the wood", () => {
  it("is laid on the boards in the tiles it was drawn for", () => {
    expect(DRAWN_TILE).toEqual(TILE);
  });

  it("gives the same wood for the same seed", () => {
    expect(oakPlan(SEED)).toEqual(oakPlan(SEED));
    const first = render("oak", 32, 1);
    const second = render("oak", 32, 1);
    expect(first.color).toEqual(second.color);
    expect(first.height).toEqual(second.height);
    expect(render("birch", 16, 1).color).toEqual(render("birch", 16, 1).color);
  });

  it("repeats exactly once per tile, across and along: no seam", () => {
    const plan = oakPlan(SEED);
    const next = random(7);
    const here = emptySample();
    const there = emptySample();
    for (let point = 0; point < 200; point++) {
      const u = next();
      const v = next();
      for (const [du, dv] of [
        [1, 0],
        [0, 1],
        [-1, 1],
      ]) {
        sampleOak(plan, u, v, here);
        sampleOak(plan, u + du, v + dv, there);
        expect(there.red).toBeCloseTo(here.red, 6);
        expect(there.roughness).toBeCloseTo(here.roughness, 6);
        expect(there.height).toBeCloseTo(here.height, 9);
        sampleBirch(u, v, here);
        sampleBirch(u + du, v + dv, there);
        expect(there.green).toBeCloseTo(here.green, 6);
      }
    }
  });

  it("goes on smoothly over the edge of the tile, as within it", () => {
    // The colour one step past the edge is as near to the edge's as one
    // step within the tile is: no line where the tiles meet (away from
    // the joints between leaves of veneer, which are part of the wood).
    const plan = oakPlan(SEED);
    const step = 1 / 2048;
    const a = emptySample();
    const b = emptySample();
    let edge = 0;
    let inside = 0;
    for (let index = 0; index < 400; index++) {
      const u = (index + 0.5) / 400;
      sampleOak(plan, u, 1 - step / 2, a);
      sampleOak(plan, u, step / 2, b);
      edge += Math.abs(a.red - b.red);
      sampleOak(plan, u, 0.5 - step / 2, a);
      sampleOak(plan, u, 0.5 + step / 2, b);
      inside += Math.abs(a.red - b.red);
    }
    expect(edge).toBeLessThan(inside * 2 + 1);
  });
});

describe("the wood files", () => {
  for (const [set, size] of Object.entries(SIZES) as [
    keyof typeof SIZES,
    number,
  ][]) {
    const files = woodFiles(
      TEXTURE_CEILING[set === "2k" ? "computer" : "handheld"],
    );

    it(`${set}: four WebP files of ${size} px, each at most ${MAX_BYTES[set] / 1024} KB`, async () => {
      expect(files.every((url) => url.endsWith(`-${set}.webp`))).toBe(true);
      for (const url of files) {
        const { width, height, format } = await sharp(fileOf(url)).metadata();
        expect({ width, height, format }, url).toEqual({
          width: size,
          height: size,
          format: "webp",
        });
        expect(statSync(fileOf(url)).size, url).toBeLessThanOrEqual(
          MAX_BYTES[set],
        );
      }
    });

    it(`${set}: the whole set at most ${SET_BYTES[set] / 1024} KB`, () => {
      const total = files.reduce(
        (sum, url) => sum + statSync(fileOf(url)).size,
        0,
      );
      expect(total).toBeLessThanOrEqual(SET_BYTES[set]);
    });
  }
});

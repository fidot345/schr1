import { describe, expect, it } from "vitest";
import {
  type Adaptation,
  adapt,
  createFrameMeter,
  DENSITY_CEILING,
  DETAILS,
  describeDetail,
  FIRST_ADAPTATION,
  FRAME_RATE,
  frameRate,
  isWeakDevice,
  ladderFor,
  QUALITIES,
  qualityFor,
  qualityNote,
  REBUILDS,
  TEXTURE_CEILING,
  textureSet,
} from "@/components/wardrobe/quality";

/*
 * How much the 3D scene asks of the graphics card: the full build at
 * first, a lighter one on a weak phone and with each new build after a
 * lost context (Maxon, session 37); within a build, sharp with real
 * shadows on a phone too, stepping down while it runs when it is short of
 * frames (Maxon, session 63).
 */

/** A browser that tells `memory` (GiB) and `cores`, as navigator does. */
const device = (memory: number | undefined, cores: number): Navigator => {
  const fake: Navigator = Object.create(navigator);
  Object.defineProperty(fake, "hardwareConcurrency", { value: cores });
  if (memory !== undefined) {
    Object.defineProperty(fake, "deviceMemory", { value: memory });
  }
  return fake;
};

/** Screens: a Pixel 7, an iPhone, a plain monitor, a laptop of 1.5, a Retina display. */
const SCREEN = { pixel7: 2.625, iphone: 3, monitor: 1, laptop: 1.5, retina: 2 };

describe("qualityFor", () => {
  it("starts with smooth edges, 2K wood, sharp at a slant, at the top of the details", () => {
    expect(qualityFor(0, false)).toEqual({
      antialias: true,
      textureSize: 2048,
      anisotropy: 16,
      contactShadows: 512,
      environment: 256,
      detail: 0,
    });
  });

  it("starts one build lighter on a weak device: no smoothing, 1.5 pixels, no real shadows", () => {
    const weak = qualityFor(0, true);
    expect(weak).toBe(QUALITIES[1]);
    expect(weak.antialias).toBe(false);
    expect(DETAILS[weak.detail]).toEqual({ density: 1.5, shadows: 0 });
  });

  it("gets lighter with each new build and stays at the lightest", () => {
    const builds = Array.from({ length: REBUILDS + 1 }, (_, build) =>
      qualityFor(build, false),
    );

    expect(builds).toEqual([
      QUALITIES[0],
      QUALITIES[1],
      QUALITIES[2],
      QUALITIES[2],
    ]);
  });

  it("asks less of every setting from build to build", () => {
    for (let build = 1; build < QUALITIES.length; build++) {
      const lighter = QUALITIES[build];
      const before = QUALITIES[build - 1];
      expect(lighter.detail).toBeGreaterThan(before.detail);
      expect(lighter.textureSize).toBeLessThanOrEqual(before.textureSize);
      expect(lighter.anisotropy).toBeLessThan(before.anisotropy);
      expect(lighter.contactShadows).toBeLessThanOrEqual(before.contactShadows);
      expect(lighter.environment).toBeLessThan(before.environment);
      expect(Number(lighter.antialias)).toBeLessThanOrEqual(
        Number(before.antialias),
      );
    }
    // The lightest one draws one canvas pixel per CSS pixel, without real shadows.
    expect(DETAILS[QUALITIES[QUALITIES.length - 1].detail]).toEqual({
      density: 1,
      shadows: 0,
    });
  });
});

describe("textureSet", () => {
  it("gives a computer the 2K wood and a phone or tablet the 1K wood", () => {
    expect(textureSet(TEXTURE_CEILING.computer)).toBe("2k");
    expect(textureSet(TEXTURE_CEILING.handheld)).toBe("1k");
    // The first build on a phone: 2K asked for, 1K the most it gets.
    expect(
      textureSet(Math.min(QUALITIES[0].textureSize, TEXTURE_CEILING.handheld)),
    ).toBe("1k");
  });

  it("takes the 1K files for the lighter builds, which draw them smaller", () => {
    expect(textureSet(QUALITIES[1].textureSize)).toBe("1k");
    expect(textureSet(QUALITIES[2].textureSize)).toBe("1k");
  });
});

describe("DETAILS", () => {
  it("starts sharp with real shadows and ends at one pixel per CSS pixel without them", () => {
    expect(DETAILS[0]).toEqual({ density: 2.5, shadows: 2048 });
    expect(DETAILS.at(-1)).toEqual({ density: 1, shadows: 0 });
  });

  it("asks less with every step: fewer pixels or a smaller shadow map, never more", () => {
    for (let step = 1; step < DETAILS.length; step++) {
      const lighter = DETAILS[step];
      const before = DETAILS[step - 1];
      expect(lighter.density).toBeLessThanOrEqual(before.density);
      expect(lighter.shadows).toBeLessThanOrEqual(before.shadows);
      expect(
        lighter.density < before.density || lighter.shadows < before.shadows,
      ).toBe(true);
    }
  });

  it("goes down in pixels first and drops the real shadows only near the end", () => {
    const firstWithout = DETAILS.findIndex((detail) => detail.shadows === 0);
    expect(firstWithout).toBe(DETAILS.length - 2);
    expect(DETAILS[firstWithout - 1].density).toBeLessThanOrEqual(1.75);
  });
});

describe("ladderFor", () => {
  const handheld = DENSITY_CEILING.handheld;
  const computer = DENSITY_CEILING.computer;

  it("gives a Pixel 7 2.5 pixels per CSS pixel with real shadows at first, then every step", () => {
    expect(ladderFor(0, handheld, SCREEN.pixel7)).toEqual([
      { density: 2.5, shadows: 2048 },
      { density: 2, shadows: 2048 },
      { density: 1.75, shadows: 1024 },
      { density: 1.5, shadows: 0 },
      { density: 1, shadows: 0 },
    ]);
  });

  it("keeps a phone of 3 pixels per CSS pixel at 2.5", () => {
    expect(ladderFor(0, handheld, SCREEN.iphone)[0].density).toBe(2.5);
  });

  it("keeps a computer at the brief's 1.75 at most", () => {
    expect(ladderFor(0, computer, SCREEN.retina)).toEqual([
      { density: 1.75, shadows: 2048 },
      { density: 1.75, shadows: 1024 },
      { density: 1.5, shadows: 0 },
      { density: 1, shadows: 0 },
    ]);
  });

  it("leaves out the steps that would change nothing on a plain monitor", () => {
    expect(ladderFor(0, computer, SCREEN.monitor)).toEqual([
      { density: 1, shadows: 2048 },
      { density: 1, shadows: 1024 },
      { density: 1, shadows: 0 },
    ]);
    expect(ladderFor(0, computer, SCREEN.laptop)).toEqual([
      { density: 1.5, shadows: 2048 },
      { density: 1.5, shadows: 1024 },
      { density: 1.5, shadows: 0 },
      { density: 1, shadows: 0 },
    ]);
  });

  it("starts a lighter build further down", () => {
    expect(ladderFor(QUALITIES[1].detail, handheld, SCREEN.pixel7)).toEqual([
      { density: 1.5, shadows: 0 },
      { density: 1, shadows: 0 },
    ]);
    expect(ladderFor(QUALITIES[2].detail, handheld, SCREEN.pixel7)).toEqual([
      { density: 1, shadows: 0 },
    ]);
  });

  it("never goes under one pixel per CSS pixel, even on a page zoomed out", () => {
    for (const detail of ladderFor(0, handheld, 0.8)) {
      expect(detail.density).toBe(1);
    }
  });
});

describe("frameRate", () => {
  it("counts frames a second from the gaps between them", () => {
    expect(frameRate(Array(30).fill(1000 / 60))).toBeCloseTo(60, 5);
    expect(frameRate([500, 500])).toBeCloseTo(2, 5);
  });

  it("does not take a single hitch for the rate", () => {
    const gaps = [...Array(29).fill(1000 / 60), 120];
    expect(frameRate(gaps)).toBeCloseTo(60, 5);
  });

  it("sees a rate that keeps missing every third frame", () => {
    // 60 Hz, two frames on time and one a frame late: 45 frames a second.
    const gaps = Array.from({ length: 30 }, (_, n) =>
      n % 3 === 2 ? 2000 / 60 : 1000 / 60,
    );
    expect(frameRate(gaps)).toBeLessThan(FRAME_RATE.least);
  });
});

describe("createFrameMeter", () => {
  /** Feeds `count` frames `gap` ms apart, each in the next frame of the page; the rates measured. */
  const run = (
    meter: ReturnType<typeof createFrameMeter>,
    start: number,
    count: number,
    gap: number,
    ticks = 1,
  ) => {
    const rates: number[] = [];
    for (let n = 0; n < count; n++) {
      const rate = meter.frame(start + n * gap, ticks);
      if (rate !== null) rates.push(rate);
    }
    return rates;
  };

  it("measures about half a second of frames at 60 a second, after skipping the first", () => {
    const meter = createFrameMeter();
    const frames = 1 + FRAME_RATE.skip + FRAME_RATE.gaps;
    const rates = run(meter, 0, frames - 1, 1000 / 60);
    expect(rates).toEqual([]);
    const last = meter.frame(((frames - 1) * 1000) / 60, 1);
    expect(last).toBeCloseTo(60, 5);
  });

  it("measures slow frames too, by the second", () => {
    const meter = createFrameMeter();
    // 4 frames a second: a slow phone or a software renderer.
    const rates = run(meter, 0, 12, 250);
    expect(rates.length).toBeGreaterThanOrEqual(1);
    expect(rates[0]).toBeCloseTo(4, 5);
  });

  it("does not count a pause in the scroll as a frame", () => {
    const meter = createFrameMeter();
    run(meter, 0, 1 + FRAME_RATE.skip + 10, 1000 / 60);
    // Two seconds without a frame of the scene, while the page had 120.
    expect(meter.frame(5000, 120)).toBeNull();
    const rates = run(meter, 5000 + 1000 / 60, 20, 1000 / 60);
    expect(rates).toHaveLength(1);
    expect(rates[0]).toBeCloseTo(60, 5);
  });

  it("skips the first gaps again after a reset", () => {
    const meter = createFrameMeter();
    run(meter, 0, 20, 1000 / 60);
    meter.reset();
    // A slow first frame after a change of detail: new shaders, a new size.
    expect(meter.frame(1000, 1)).toBeNull();
    expect(meter.frame(1300, 1)).toBeNull();
    const rates = run(meter, 1300 + 1000 / 60, 40, 1000 / 60);
    expect(rates[0]).toBeCloseTo(60, 5);
  });
});

describe("adapt", () => {
  const STEPS = 5;
  const at = (step: number, before: number | null = null): Adaptation => ({
    step,
    before,
    settled: false,
  });

  it("keeps the detail while the frames are enough", () => {
    expect(adapt(FIRST_ADAPTATION, 60, STEPS)).toEqual(at(0));
    expect(adapt(at(2), 58, STEPS)).toEqual(at(2));
    // A screen of 120 Hz with room to spare.
    expect(adapt(FIRST_ADAPTATION, 118, STEPS)).toEqual(at(0));
  });

  it("goes one step lighter when the frames fall short", () => {
    expect(adapt(FIRST_ADAPTATION, 41, STEPS)).toEqual(at(1, 41));
  });

  it("goes on down while each step brings more frames", () => {
    let state = adapt(FIRST_ADAPTATION, 30, STEPS);
    state = adapt(state, 38, STEPS);
    state = adapt(state, 47, STEPS);
    expect(state).toEqual(at(3, 47));
    expect(adapt(state, 60, STEPS)).toEqual(at(3));
  });

  it("undoes a step that brought hardly more frames, and stays there", () => {
    // 30 frames a second, a step lighter still 31: a phone saving power.
    const state = adapt(adapt(FIRST_ADAPTATION, 30, STEPS), 31, STEPS);
    expect(state).toEqual({ step: 0, before: null, settled: true });
    expect(adapt(state, 20, STEPS)).toBe(state);
  });

  it("settles at the lightest step", () => {
    const lightest = { step: STEPS - 1, before: null, settled: false };
    expect(adapt(lightest, 20, STEPS)).toEqual({
      step: STEPS - 1,
      before: null,
      settled: true,
    });
    expect(adapt(FIRST_ADAPTATION, 20, 1)).toEqual({
      step: 0,
      before: null,
      settled: true,
    });
  });

  it("steps down again later when the frames fall short again", () => {
    // Enough at step 1, then the phone warms up.
    const held = adapt(adapt(FIRST_ADAPTATION, 45, STEPS), 60, STEPS);
    expect(adapt(held, 44, STEPS)).toEqual(at(2, 44));
  });
});

describe("the console note", () => {
  const ladder = ladderFor(0, DENSITY_CEILING.handheld, SCREEN.pixel7);

  it("names the detail in words", () => {
    expect(describeDetail(ladder[0])).toBe(
      "2.5 pixels per CSS pixel, real shadows 2048",
    );
    expect(describeDetail(ladder[4])).toBe(
      "1 pixel per CSS pixel, no real shadows",
    );
  });

  it("tells the first measure, every step and the end, and nothing else", () => {
    const first = adapt(FIRST_ADAPTATION, 60.4, ladder.length);
    expect(qualityNote(FIRST_ADAPTATION, first, 60.4, ladder, true)).toBe(
      "60 fps, kept: 2.5 pixels per CSS pixel, real shadows 2048.",
    );
    expect(qualityNote(first, first, 60, ladder, false)).toBeNull();

    const lighter = adapt(FIRST_ADAPTATION, 41, ladder.length);
    expect(qualityNote(FIRST_ADAPTATION, lighter, 41, ladder, true)).toBe(
      "41 fps, one step lighter: 2 pixels per CSS pixel, real shadows 2048.",
    );

    const back = adapt(lighter, 42, ladder.length);
    expect(qualityNote(lighter, back, 42, ladder, false)).toBe(
      "42 fps, hardly more than one step up: back to 2.5 pixels per CSS pixel, real shadows 2048, kept.",
    );

    const lightest: Adaptation = { step: 4, before: null, settled: false };
    const end = adapt(lightest, 20, ladder.length);
    expect(qualityNote(lightest, end, 20, ladder, false)).toBe(
      "20 fps, the lightest already: 1 pixel per CSS pixel, no real shadows.",
    );
  });
});

describe("isWeakDevice", () => {
  it("finds a phone of 2 GiB or less, or of 4 cores or fewer, weak", () => {
    expect(isWeakDevice(device(2, 8))).toBe(true);
    expect(isWeakDevice(device(1, 8))).toBe(true);
    expect(isWeakDevice(device(8, 4))).toBe(true);
  });

  it("finds a phone of 4 GiB and 8 cores, or one that does not tell its memory, not weak", () => {
    expect(isWeakDevice(device(4, 8))).toBe(false);
    expect(isWeakDevice(device(undefined, 8))).toBe(false);
  });

  it("does not count unknown cores as few", () => {
    expect(isWeakDevice(device(undefined, 0))).toBe(false);
  });
});
